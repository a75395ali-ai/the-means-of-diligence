import { describe, it, expect } from "vitest";
import {
  createStudyThread,
  makeStudyMessage,
  parseStudyThreads,
  updateStudyThread,
  studyDemoText,
} from "@/lib/study-threads";
const context = {
  gradeId: "11111111-1111-4111-8111-111111111111",
  subjectId: "22222222-2222-4222-8222-222222222222",
  modelId: "revision" as const,
  topic: "",
  difficulty: "beginner" as const,
  year: "",
  term: "all",
  unit: "",
};
describe("المحادثات المنفصلة المحفوظة على الجهاز", () => {
  it("يستعيد محادثتين ورسائل كل منهما دون خلط", () => {
    const first = createStudyThread(context, "الرياضيات");
    const second = createStudyThread(context, "الأحياء");
    const updated = { ...first, messages: [makeStudyMessage("user", "سؤالي في الرياضيات")] };
    const restored = parseStudyThreads(JSON.stringify(updateStudyThread([first, second], updated)));
    expect(restored[0]?.id).toBe(first.id);
    expect(restored[0]?.messages[0]?.parts[0]?.text).toBe("سؤالي في الرياضيات");
    expect(restored[1]?.id).toBe(second.id);
    expect(restored[1]?.messages).toEqual([]);
  });
  it("لا ينشئ محادثات تلقائية عند قراءة تخزين فارغ", () => {
    expect(parseStudyThreads(null)).toEqual([]);
  });
  it("يرفض سجلات تالفة بدلاً من استبدال البيانات الأصلية", () => {
    expect(() => parseStudyThreads('{"invalid":true}')).toThrow();
  });
  it("يصنف رسائل المساعد بوصفها تجريبية", () => {
    expect(makeStudyMessage("assistant", studyDemoText(context, true)).metadata.source).toBe(
      "demo",
    );
  });
  it("يحفظ الإجابات الحقيقية دون تغيير تصنيف الرسائل التجريبية السابقة", () => {
    const thread = createStudyThread(context, "رياضيات");
    thread.messages = [makeStudyMessage("assistant", "قديم"), makeStudyMessage("assistant", "س = 4", "general")];
    const restored = parseStudyThreads(JSON.stringify([thread]));
    expect(restored[0]?.messages[0]?.metadata.source).toBe("demo");
    expect(restored[0]?.messages[1]?.metadata.source).toBe("general");
    expect(restored[0]?.messages[1]?.parts[0]?.text).toBe("س = 4");
  });
});
