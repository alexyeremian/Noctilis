const SENDER = { email: "contact@noctilis.fr", name: "NOCTILIS" };

export function verificationMailReady(): boolean {
  return Boolean(process.env.BREVO_API_KEY?.trim());
}

async function send(to: string, subject: string, text: string): Promise<void> {
  const key = process.env.BREVO_API_KEY?.trim();
  if (!key) return;
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": key,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: SENDER,
      to: [{ email: to }],
      subject,
      textContent: text,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("verify_mail_failed");
}

export async function sendVerificationLink(email: string, link: string): Promise<void> {
  await send(
    email,
    "Votre entrée NOCTILIS",
    `Quelqu'un a demandé un accès pour cette adresse. Si c'est vous, ouvrez le lien et choisissez votre mot de passe. Le lien seul ne connecte personne. Il expire dans trente minutes.\n\n${link}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.`
  );
}

export async function sendExistingAccountNotice(email: string): Promise<void> {
  await send(
    email,
    "Votre entrée NOCTILIS",
    "Un accès existe déjà pour cette adresse. Entrez avec votre mot de passe, ou avec Google."
  );
}
