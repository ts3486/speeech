import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const RUBRICS = [
  {
    id: "logical_presentation_v1",
    name: "Logical Presentation",
    version: "1.0.0",
    json: {
      weights: {
        thesis_clarity: 0.25,
        evidence_structure: 0.25,
        signposting: 0.2,
        counterpoints: 0.15,
        summary_cta: 0.15
      },
      descriptors: {
        thesis_clarity: "Clear, concise thesis stated early; scope/purpose.",
        evidence_structure: "Claims with examples/data; coherent flow.",
        signposting: "Transitions, road-mapping, verbal cues.",
        counterpoints: "Acknowledges and addresses alternatives/risks.",
        summary_cta: "Concise wrap-up with takeaway or CTA."
      }
    }
  },
  {
    id: "storytelling_v1",
    name: "Storytelling",
    version: "1.0.0",
    json: {
      weights: {
        hook: 0.2,
        narrative_arc: 0.2,
        vivid_detail: 0.2,
        pacing: 0.2,
        ending_callback: 0.2
      },
      descriptors: {
        hook: "Opens with a curiosity-triggering hook.",
        narrative_arc: "Setup-conflict-resolution arc.",
        vivid_detail: "Specific imagery and concrete details.",
        pacing: "Cadence, pauses, and momentum.",
        ending_callback: "Memorable close tying back to the hook."
      }
    }
  }
];

const CATEGORIES = [
  { id: "storytelling", name: "Storytelling" },
  { id: "logical_presentation", name: "Logical Presentation" },
  { id: "interview", name: "Interview Q&A" },
  { id: "product_pitch", name: "Product Pitch" },
  { id: "ielts_toefl", name: "IELTS / TOEFL" }
];

const TOPICS = [
  { id: "topic-story-1", categoryId: "storytelling", text: "Share a moment when you overcame a major challenge.", difficulty: "medium", locale: "en" },
  { id: "topic-story-2", categoryId: "storytelling", text: "Describe a memorable travel experience that changed your perspective.", difficulty: "medium", locale: "en" },
  { id: "topic-story-3", categoryId: "storytelling", text: "Tell the story of someone who inspired you to change.", difficulty: "easy", locale: "en" },
  { id: "topic-story-4", categoryId: "storytelling", text: "Explain how a small decision led to a big outcome in your life.", difficulty: "hard", locale: "en" },
  { id: "topic-story-ja-1", categoryId: "storytelling", text: "あなたの価値観が変わった経験について語ってください。", difficulty: "medium", locale: "ja" },
  { id: "topic-story-ja-2", categoryId: "storytelling", text: "幼い頃の思い出で今も大切にしていることは何ですか。", difficulty: "easy", locale: "ja" },
  { id: "topic-story-ja-3", categoryId: "storytelling", text: "失敗が成功につながった経験を話してください。", difficulty: "hard", locale: "ja" },
  { id: "topic-logical-1", categoryId: "logical_presentation", text: "Present a proposal for a four-day work week to your leadership team.", difficulty: "hard", locale: "en" },
  { id: "topic-logical-2", categoryId: "logical_presentation", text: "Explain why your organization should invest in mentorship programs.", difficulty: "medium", locale: "en" },
  { id: "topic-logical-3", categoryId: "logical_presentation", text: "Outline a plan to reduce product onboarding time by 30% within one quarter.", difficulty: "hard", locale: "en" },
  { id: "topic-logical-ja-1", categoryId: "logical_presentation", text: "新製品のサブスクリプションモデル導入について提案してください。", difficulty: "hard", locale: "ja" },
  { id: "topic-logical-ja-2", categoryId: "logical_presentation", text: "社内のリモートワーク制度を改善する提案をしてください。", difficulty: "medium", locale: "ja" },
  { id: "topic-interview-1", categoryId: "interview", text: "Answer: Tell me about a time you resolved a conflict on your team.", difficulty: "medium", locale: "en" },
  { id: "topic-interview-2", categoryId: "interview", text: "Respond to an interviewer asking about your greatest weakness.", difficulty: "easy", locale: "en" },
  { id: "topic-interview-3", categoryId: "interview", text: "Describe how you stay organized when juggling multiple deadlines.", difficulty: "medium", locale: "en" },
  { id: "topic-interview-ja-1", categoryId: "interview", text: "面接官に、チームで起きた問題をどのように解決したか説明してください。", difficulty: "medium", locale: "ja" },
  { id: "topic-pitch-1", categoryId: "product_pitch", text: "Pitch a productivity app for remote engineering teams.", difficulty: "hard", locale: "en" },
  { id: "topic-pitch-2", categoryId: "product_pitch", text: "Sell a sustainable smart home device to environmentally conscious buyers.", difficulty: "medium", locale: "en" },
  { id: "topic-pitch-ja-1", categoryId: "product_pitch", text: "日本市場向け健康管理アプリのプロダクトピッチをしてください。", difficulty: "medium", locale: "ja" },
  { id: "topic-ielts-1", categoryId: "ielts_toefl", text: "IELTS Task 2: Some people think libraries are obsolete. Discuss both views and give your opinion.", difficulty: "hard", locale: "en" },
  { id: "topic-ielts-2", categoryId: "ielts_toefl", text: "TOEFL Speaking: Describe a significant technological change in the past decade.", difficulty: "medium", locale: "en" },
  { id: "topic-ielts-3", categoryId: "ielts_toefl", text: "TOEFL Speaking: Do you agree that students should work while studying? Give reasons.", difficulty: "medium", locale: "en" }
];

async function main() {
  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: { name: category.name },
      create: category
    });
  }

  for (const rubric of RUBRICS) {
    await prisma.rubric.upsert({
      where: {
        id_version: {
          id: rubric.id,
          version: rubric.version
        }
      },
      update: {
        name: rubric.name,
        json: rubric.json
      },
      create: rubric
    });
  }

  for (const topic of TOPICS) {
    await prisma.topic.upsert({
      where: { id: topic.id },
      update: topic,
      create: topic
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
