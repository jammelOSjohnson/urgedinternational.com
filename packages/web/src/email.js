import emailjs from "emailjs-com";

/** @type {Map<string, number>} */
const recentSends = new Map();

var sendEmail = async function sendEmail(
  SERVICE_ID,
  TEMPLATE_ID,
  RequestParams,
  USER_ID
) {
  var res = await emailjs
    .send(SERVICE_ID, TEMPLATE_ID, RequestParams, USER_ID)
    .then(
      function (result) {
        ////console.log(result.text);
        return true;
      },
      function (error) {
        console.log(error.text);
        return false;
      }
    )
    .catch((err) => {
      console.log(err);
      return false;
    });

  return res;
};

/**
 * Sends via EmailJS at most once per dedupeKey within ttlMs.
 * Returns true if already sent recently (caller treats as success / no-op).
 */
var sendEmailOnce = async function sendEmailOnce(
  dedupeKey,
  SERVICE_ID,
  TEMPLATE_ID,
  RequestParams,
  USER_ID,
  ttlMs = 10 * 60 * 1000
) {
  const key = String(dedupeKey || "").trim().toLowerCase();
  if (!key) {
    return sendEmail(SERVICE_ID, TEMPLATE_ID, RequestParams, USER_ID);
  }

  const now = Date.now();
  const prev = recentSends.get(key);
  if (prev != null && now - prev < ttlMs) {
    return true;
  }

  recentSends.set(key, now);
  const res = await sendEmail(
    SERVICE_ID,
    TEMPLATE_ID,
    RequestParams,
    USER_ID
  );
  if (!res) {
    recentSends.delete(key);
  }
  return res;
};

export { sendEmailOnce };
export default sendEmail;
