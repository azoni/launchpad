import { UnsubscribeForm } from "./UnsubscribeForm";

export const metadata = { title: "Stop the e-mails", robots: { index: false, follow: false } };

export default function UnsubscribePage() {
  return (
    <div className="wrap pt-10">
      <h1 className="text-title">Stop the e-mails</h1>
      <p className="prose-width mt-4 mb-7 text-[1.15rem]">Type the address we write to, and we will not write to it again.</p>
      <UnsubscribeForm />
    </div>
  );
}
