import { redirect } from "next/navigation";

/** Use the live account privacy controls rather than sample security records. */
export default function Page() {
  redirect("/settings/trust");
}
