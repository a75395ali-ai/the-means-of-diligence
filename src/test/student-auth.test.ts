import { describe, expect, it } from "vitest";
import { joinStudentName, splitStudentName, studentSignupSchema } from "@/lib/auth";

const validStudent = {
  firstName: "علي",
  lastName: "عامر",
  email: "ali@example.com",
  password: "password123",
  confirm: "password123",
  grade: "secondary-3",
};

describe("تسجيل الطالب المبسط", () => {
  it("يقبل الاسم الأول واللقب والصف والبريد وكلمة المرور فقط", () => {
    expect(studentSignupSchema.safeParse(validStudent).success).toBe(true);
  });
  it("يشترط الاسم الأول", () => {
    expect(studentSignupSchema.safeParse({ ...validStudent, firstName: "" }).success).toBe(false);
  });
  it("يشترط اللقب", () => {
    expect(studentSignupSchema.safeParse({ ...validStudent, lastName: "" }).success).toBe(false);
  });
  it("يقتصر الصف على صفوف الثانوية الثلاثة", () => {
    expect(studentSignupSchema.safeParse({ ...validStudent, grade: "secondary-4" }).success).toBe(false);
  });
  it("يجمع الاسمين للعرض والحفظ دون مسافات زائدة", () => {
    expect(joinStudentName(" علي ", " عامر ")).toBe("علي عامر");
    expect(splitStudentName("علي عامر")).toEqual({ firstName: "علي", lastName: "عامر" });
  });
});
