// app/page.tsx
import { redirect } from "next/navigation";

export default function RootPage() {
  // Kelinma login page ekata auto redirect karanawa
  redirect("/auth");
}