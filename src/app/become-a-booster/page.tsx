import { redirect } from "next/navigation";

export default function BecomeABoosterPage() {
  redirect("/apply?role=booster");
}
