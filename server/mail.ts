import nodemailer from "nodemailer"

// Sends from a Gmail account. In development without one, the mail is printed instead.
export async function sendMail(to: string, subject: string, text: string) {
  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass, NODE_ENV } = process.env
  if (!user) {
    if (NODE_ENV === "production") throw new Error("GMAIL_USER is not set")
    return console.log(`Mail to ${to}: ${subject}\n${text}`)
  }
  await nodemailer.createTransport({ service: "gmail", auth: { user, pass } })
    .sendMail({ from: `Task Ops <${user}>`, to, subject, text })
}
