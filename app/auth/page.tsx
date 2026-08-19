import { redirect } from "next/navigation";

export default function GlobalAuthRedirect() {
  redirect("/binna-banua/auth");
}
