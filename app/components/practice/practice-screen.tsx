"use client";

import { useMutation } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import type { RealtimeToken } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

const MIN_SILENCE_DBFS = -50;

function useSessionId() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId");
  return sessionId;
}

type RecordingState = "idle" | "connecting" | "recording" | "processing" | "completed";

type MeterState = {
  level: number;
  isSpeaking: boolean;
};

function computeLevel(analyser: AnalyserNode, dataArray: Uint8Array): MeterState {
  analyser.getByteTimeDomainData(dataArray);
  let sum = 0;
  for (let i = 0; i < dataArray.length; i += 1) {
    const value = (dataArray[i] - 128) / 128;
    sum += value * value;
  }
  const rms = Math.sqrt(sum / dataArray.length);
  const db = 20 * Math.log10(rms);
  return {
    level: Math.min(Math.max((db + 60) / 60, 0), 1),
    isSpeaking: db > MIN_SILENCE_DBFS
  };
}

export function PracticeScreen() {
  const sessionId = useSessionId();
  const router = useRouter();
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const hintsRef = useRef<string[]>([]);
  const hintsChannelRef = useRef<RTCDataChannel | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [recordingState, setRecordingState] = useState<RecordingState>("idle");
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [meter, setMeter] = useState<MeterState>({ level: 0, isSpeaking: false });
  const [hints, setHints] = useState<string[]>([]);
  const [connectionDetails, setConnectionDetails] = useState<{ token: RealtimeToken | null; startedAt: Date | null }>({
    token: null,
    startedAt: null
  });

  const scoringMutation = useMutation({
    mutationFn: async (payload: { sessionId: string; blobUrl: string }) => {
      await api.submitAzureAnalytics(payload.sessionId, payload.blobUrl);
      await api.triggerScore(payload.sessionId);
    }
  });

  useEffect(() => {
    if (!sessionId) {
      toast.error("Session ID missing. Create a session first.");
    }
  }, [sessionId]);

  useEffect(() => {
    return () => {
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopMeterLoop = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (analyserRef.current) {
      analyserRef.current.disconnect();
      analyserRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopAll = useCallback(() => {
    stopMeterLoop();

    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;

    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;

    hintsChannelRef.current?.close();
    hintsChannelRef.current = null;

    peerConnectionRef.current?.close();
    peerConnectionRef.current = null;

    setRecordingState("idle");
    setSecondsElapsed(0);
    hintsRef.current = [];
    setHints([]);
    setConnectionDetails({ token: null, startedAt: null });
  }, []);

  const startMeter = useCallback((stream: MediaStream) => {
    const audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 512;
    analyserRef.current = analyser;
    source.connect(analyser);
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      const state = computeLevel(analyser, dataArray);
      setMeter(state);
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  const handleCoachMessage = (event: MessageEvent) => {
    const message = String(event.data);
    hintsRef.current = [message, ...hintsRef.current].slice(0, 5);
    setHints(hintsRef.current);
  };

  const startTimer = () => {
    const started = Date.now();
    setConnectionDetails((prev) => ({ ...prev, startedAt: new Date(started) }));
    timerRef.current = setInterval(() => {
      setSecondsElapsed(Math.floor((Date.now() - started) / 1000));
    }, 1000);
  };

  const startRecording = useCallback(async () => {
    if (!sessionId) {
      toast.error("No session ID provided");
      return;
    }
    if (recordingState === "recording" || recordingState === "connecting") {
      toast.warning("Already recording");
      return;
    }
    if (typeof window === "undefined" || typeof window.MediaRecorder === "undefined") {
      toast.error("MediaRecorder API unavailable in this browser");
      return;
    }

    try {
      setRecordingState("connecting");
      const token = await api.getRealtimeToken();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 48000,
          channelCount: 1,
          noiseSuppression: true,
          echoCancellation: true
        }
      });
      mediaStreamRef.current = stream;
      startMeter(stream);

      const pc = new RTCPeerConnection({
        iceServers: token.iceServers.length ? token.iceServers : undefined
      });
      peerConnectionRef.current = pc;
      setConnectionDetails({ token, startedAt: null });

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
          toast.error("Realtime connection lost");
          stopAll();
        }
      };

      pc.onicecandidateerror = (event) => {
        console.warn("ICE error", event);
      };

      const hintsChannel = pc.createDataChannel("coach");
      hintsChannelRef.current = hintsChannel;
      hintsChannel.onmessage = handleCoachMessage;

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const recorder = new MediaRecorder(stream, {
        mimeType: "audio/webm;codecs=opus",
        audioBitsPerSecond: 128000
      });
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      await pc.setLocalDescription(offer);
      const answerSdp = await api.submitOffer(offer.sdp ?? "");
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });

      recorder.start(1000);
      setRecordingState("recording");
      startTimer();

      recorder.onstop = async () => {
        stopMeterLoop();
        setMeter({ level: 0, isSpeaking: false });
        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        if (audioChunksRef.current.length === 0) {
          return;
        }
        setRecordingState("processing");
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        try {
          const upload = await api.requestUploadUrl(sessionId, "audio/webm");
          await fetch(upload.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": "audio/webm" },
            body: blob
          });
          await scoringMutation.mutateAsync({ sessionId, blobUrl: upload.publicUrl });
          toast.success("Scoring in progress", { description: "Redirecting to results" });
          router.push(`/results/${sessionId}`);
        } catch (error) {
          console.error(error);
          toast.error("Failed to process recording", { description: (error as Error).message });
          setRecordingState("idle");
        }
      };
    } catch (error) {
      console.error(error);
      toast.error("Microphone connection failed", { description: (error as Error).message });
      stopAll();
    }
  }, [recordingState, router, scoringMutation, sessionId, startMeter, stopAll]);

  const stopRecording = () => {
    if (recordingState !== "recording") {
      return;
    }
    mediaRecorderRef.current?.stop();
    hintsChannelRef.current?.close();
    peerConnectionRef.current?.close();
    peerConnectionRef.current = null;
    hintsChannelRef.current = null;
    setRecordingState("processing");
  };

  const formattedTimer = new Date(secondsElapsed * 1000).toISOString().substring(14, 19);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10">
      <section className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold">Practice session</h1>
        <p className="text-muted-foreground">
          Grant microphone access to start streaming live audio to our realtime coach. We monitor
          latency, volume, and inactivity so nudges stay timely and respectful.
        </p>
      </section>

      {!sessionId && (
        <Card className="border-amber-300 bg-amber-50 text-amber-900">
          <p className="font-medium">No session configured</p>
          <p className="text-sm">
            Go back to the home page and create a session first. We&apos;ll pre-fill your topic,
            rubric, and locale there.
          </p>
        </Card>
      )}

      <section className="grid gap-6 md:grid-cols-[2fr,1fr]">
        <Card className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="text-sm text-muted-foreground">Status</span>
            <div className="flex items-center gap-3 text-lg font-semibold">
              <span
                className={`h-3 w-3 rounded-full ${
                  recordingState === "recording"
                    ? "bg-emerald-500"
                    : recordingState === "processing"
                    ? "bg-amber-500"
                    : recordingState === "connecting"
                    ? "bg-sky-500"
                    : "bg-muted"
                }`}
              />
              <span className="capitalize">{recordingState}</span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-dashed border-muted-foreground/40 p-4">
            <div>
              <p className="text-sm text-muted-foreground">Elapsed</p>
              <p className="text-2xl font-semibold tabular-nums">{formattedTimer}</p>
            </div>
            <div className="flex w-48 flex-col gap-2">
              <Progress value={meter.level * 100} />
              <span className="text-xs text-muted-foreground">
                {meter.isSpeaking ? "Voice detected" : "Silence"}
              </span>
            </div>
          </div>

          <div className="flex gap-3">
            <Button onClick={startRecording} disabled={!sessionId || recordingState === "recording" || recordingState === "connecting" || recordingState === "processing"}>
              {recordingState === "connecting" ? "Connecting…" : "Start microphone"}
            </Button>
            <Button
              variant="outline"
              onClick={stopRecording}
              disabled={recordingState !== "recording"}
            >
              Stop &amp; score
            </Button>
            <Button variant="ghost" onClick={stopAll}>
              Reset
            </Button>
          </div>
        </Card>

        <Card className="flex h-full flex-col gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-muted-foreground">Live coaching channel</p>
            {connectionDetails.token && <Badge variant="outline">Token active</Badge>}
          </div>
          <div className="flex grow flex-col gap-2 overflow-y-auto rounded-lg border border-border/60 bg-background/60 p-4 text-sm">
            {hints.length === 0 && (
              <p className="text-muted-foreground">Coach nudges will appear here.</p>
            )}
            {hints.map((hint, index) => (
              <div key={index} className="rounded-md bg-primary/10 px-3 py-2 text-primary">
                {hint}
              </div>
            ))}
          </div>
          {connectionDetails.token && connectionDetails.startedAt && (
            <div className="text-xs text-muted-foreground">
              Ephemeral token expires {new Date(connectionDetails.token.expiresAt).toLocaleTimeString()}
            </div>
          )}
        </Card>
      </section>

      <section className="grid gap-4 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">How scoring works</h2>
        <ol className="grid gap-2 list-decimal pl-4">
          <li>Live audio streams to OpenAI Realtime for hints while we record locally.</li>
          <li>When you stop, audio uploads to S3 (or mock storage in dev).</li>
          <li>Azure Speech returns the transcript, pronunciation, fluency, and prosody metrics.</li>
          <li>Mastra workflow computes fillers/min, pause ratio, sentence variance, and calls the scoring agent.</li>
          <li>You&apos;ll see the transcript, metrics, rubric subscores, and final tips on the results screen.</li>
        </ol>
      </section>
    </main>
  );
}
