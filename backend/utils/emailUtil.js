const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_ID,
    pass: process.env.GMAIL_PASSWORD,
  },
});

/**
 * 이메일 전송 함수 (text 또는 html 모두 가능)
 */
async function sendEmail({ to, subject, text, html }) {
  const mailOptions = { from: process.env.GMAIL_ID, to, subject };

  if (html) {
    mailOptions.html = html; // HTML 우선
  } else if (text) {
    mailOptions.text = text;
  } else {
    throw new Error('text 또는 html 중 하나는 필수입니다.');
  }

  return transporter.sendMail(mailOptions);
}

/**
 * 이메일 인증번호 발송
 */
async function sendVerificationEmail(toEmail, code) {
  const htmlContent = `
    <table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fcf8f0" style="padding: 60px 0; font-family: 'Georgia', 'Times New Roman', serif;">
      <tr>
        <td align="center">
          <!-- 소설책 카드 -->
          <table width="480" cellpadding="0" cellspacing="0" border="0" bgcolor="#fffaf0" style="border-radius: 10px; padding: 40px 35px; text-align: center; border: 1px solid #e0dcd0;">
            <tr>
              <td align="center">
                <div style="text-align: center; line-height: 1.6;">

                  <!-- 제목 -->
                  <h2 style="color: #5a3e2b; font-size: 28px; margin-bottom: 30px; font-family: 'Palatino Linotype', 'Book Antiqua', serif; font-weight: normal;">
                    노벨하이 이메일 인증코드
                  </h2>

                  <!-- 안내 문구 -->
                  <p style="color: #4b3a2b; font-size: 16px; margin-bottom: 15px;">
                    안녕하세요!
                  </p>
                  <p style="color: #4b3a2b; font-size: 16px; margin-bottom: 40px;">
                    아래 인증번호를 <strong style="color:#a3542d;">3분</strong> 내에 입력해주세요:
                  </p>

                  <!-- 인증번호 박스 -->
                  <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 0 auto 40px auto;">
                    <tr>
                      <td bgcolor="#f6e8dd" style="padding: 22px 55px; font-size: 30px; font-weight: bold; color: #a3542d; border: 2px dashed #d8c3b0; border-radius: 8px; letter-spacing: 10px; text-align: center;">
                        ${code}
                      </td>
                    </tr>
                  </table>

                  <!-- 하단 안내 -->
                  <p style="color: #888888; font-size: 12px; margin-top: 15px;">
                    이 메일은 발신 전용입니다. 회신하지 마세요.
                  </p>

                </div>
              </td>
            </tr>
          </table>
          <!-- /소설책 카드 -->
        </td>
      </tr>
    </table>
  `;

  return sendEmail({
    to: toEmail,
    subject: '노벨하이 이메일 인증코드',
    html: htmlContent
  });
}

/**
 * 결제 성공 이메일
 */
async function sendPaymentSuccessEmail(toEmail, amount) {
  return sendEmail({
    to: toEmail,
    subject: '[웹소설] 구독 결제 성공',
    text: `${amount}원이 결제되었습니다. 구독 감사합니다!`
  });
}

/**
 * 결제 실패 이메일
 */
async function sendPaymentFailEmail(toEmail, amount) {
  return sendEmail({
    to: toEmail,
    subject: '[웹소설] 구독 결제 실패',
    text: `${amount}원 결제에 실패했습니다. 카드 정보를 확인해주세요.`
  });
}

/**
 * 인증코드 생성
 */
function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPaymentSuccessEmail,
  sendPaymentFailEmail,
  generateVerificationCode
};
