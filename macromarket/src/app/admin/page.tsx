import type { Metadata } from "next";
import { Desk } from "./Desk";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <Desk />;
}
