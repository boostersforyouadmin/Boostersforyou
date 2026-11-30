import { redirect } from "next/navigation";

export default function CoachApplyPage() {
  redirect("/apply?role=coach");
}
