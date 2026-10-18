// Starting texts for the legal pages, used until the creator writes their own in the studio.
// They are a plain-language outline, not legal advice: the creator should have them checked.

export const defaultTerms = (name: string, email: string) => `These terms apply to ${name} (the "site").

1. Adults only. You must be at least 18 years old, or the age of majority where you live, to use the site.
2. Membership. Memberships renew automatically at the price shown when you joined until you cancel. Cancelling stops future charges; you keep access until the end of the period you paid for.
3. Payments are processed by our payment provider, whose name appears on the payment page and on your statement.
4. Refunds are handled case by case. Write to ${email || "our support address"}.
5. Content is for your personal viewing only. Copying, sharing, recording or redistributing it is not allowed and may lead to your account being closed without refund.
6. Everyone shown on the site was 18 or older when the material was made, and consented to it being made and published.
7. We may close accounts that break these terms.
8. Report any content you believe breaks the law or these terms through the "Report content" link. We review every report.`;

export const defaultPrivacy = (name: string, email: string) => `This notice explains what ${name} (the "site") keeps about you.

What we keep: your email, display name, a password hash (never the password itself), your membership history and whether you agreed to receive emails.
What we don't keep: card numbers. Payments are handled entirely by our payment provider.
Why: to give you access to what you paid for, to answer you, and, only if you agreed, to email you about new posts and offers.
Cookies: one cookie keeps you signed in, one remembers that you confirmed your age, one remembers which link brought you here.
Sharing: we don't sell your data. Our hosting, storage and payment providers process it on our behalf.
Your rights: you can delete your account from the Account page at any time, or ask for a copy of your data at ${email || "our support address"}.`;
