import { BookOpen, Moon, PenLine, Languages, Sigma, Atom, FlaskConical, Leaf, type LucideIcon } from "lucide-react";
const MAP: Record<string, LucideIcon> = { BookOpen, Moon, PenLine, Languages, Sigma, Atom, FlaskConical, Leaf };
export function SubjectIcon({ name, className }: { name: string; className?: string }) {
  const I = MAP[name] ?? BookOpen;
  return <I className={className} />;
}
