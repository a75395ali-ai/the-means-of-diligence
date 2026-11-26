// بيانات تجريبية فقط — ليست محتوى رسمياً من وزارة التربية والتعليم اليمنية.
export type GradeId = "10" | "11" | "12";

export const GRADES: { id: GradeId; name: string; short: string }[] = [
  { id: "10", name: "الصف الأول الثانوي", short: "الأول" },
  { id: "11", name: "الصف الثاني الثانوي", short: "الثاني" },
  { id: "12", name: "الصف الثالث الثانوي", short: "الثالث" },
];

export const SUBJECTS = [
  { id: "quran", name: "القرآن الكريم", icon: "BookOpen" },
  { id: "islamic", name: "التربية الإسلامية", icon: "Moon" },
  { id: "arabic", name: "اللغة العربية", icon: "PenLine" },
  { id: "english", name: "اللغة الإنجليزية", icon: "Languages" },
  { id: "math", name: "الرياضيات", icon: "Sigma" },
  { id: "physics", name: "الفيزياء", icon: "Atom" },
  { id: "chemistry", name: "الكيمياء", icon: "FlaskConical" },
  { id: "biology", name: "الأحياء", icon: "Leaf" },
] as const;

export type SubjectId = (typeof SUBJECTS)[number]["id"];

export const EXAM_YEARS = [2024, 2023, 2022, 2021, 2020];

export const SAMPLE_STUDENT = { name: "طالب تجريبي", grade: "12" as GradeId, school: "مدرسة نموذجية (تجريبي)", streak: 5 };

export type Task = { id: string; title: string; subject: string; time: string; minutes: number; done: boolean };

export const SAMPLE_TASKS: Task[] = [
  { id: "t1", title: "مراجعة الوحدة الأولى (عينة)", subject: "الرياضيات", time: "08:00", minutes: 45, done: true },
  { id: "t2", title: "حل تمارين الدرس الثاني (عينة)", subject: "الفيزياء", time: "10:00", minutes: 30, done: false },
  { id: "t3", title: "قراءة نص وتلخيصه (عينة)", subject: "اللغة العربية", time: "16:00", minutes: 40, done: false },
  { id: "t4", title: "حفظ مفردات جديدة (عينة)", subject: "اللغة الإنجليزية", time: "19:30", minutes: 20, done: false },
];
