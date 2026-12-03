import twilio from "twilio";

export const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

export const sendOTPviaTwilio = async (phone) => {
  return await twilioClient.verify.v2
    .services(process.env.TWILIO_VERIFY_SERVICE_ID)
    .verifications
    .create({
      to: `+91${phone}`,
      channel: "sms"
    });
};

export const verifyOTPviaTwilio = async (phone, code) => {
  return await twilioClient.verify.v2
    .services(process.env.TWILIO_VERIFY_SERVICE_ID)
    .verificationChecks
    .create({
      to: `+91${phone}`,
      code
    });
};
