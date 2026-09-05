import twilio from "twilio";

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER;

const client =
  TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN
    ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
    : null;

class SmsService {
  // appHash is optional - only Android's SMS Retriever autofill
  // needs it, fetched by the app itself via getAppHashAsync() and
  // passed up with the request-otp call. iOS autofill reads the
  // code straight from the message body, no hash involved. When
  // present, the hash MUST be the very last thing in the message -
  // that's how Android's retriever recognizes a matching SMS.
  async sendOtp(phone: string, code: string, appHash?: string): Promise<void> {
    if (!client || !TWILIO_FROM_NUMBER) {
      throw new Error(
        "Twilio not configured - set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER",
      );
    }
    const toNumber = phone.startsWith("+") ? phone : `+91${phone}`;
    const body = appHash
      ? `${code} is your GameOn verification code. Valid for 5 minutes. Do not share this with anyone.\n\n${appHash}`
      : `${code} is your GameOn verification code. Valid for 5 minutes. Do not share this with anyone.`;

    await client.messages.create({
      body,
      from: TWILIO_FROM_NUMBER,
      to: toNumber,
    });
  }
}

export default new SmsService();
