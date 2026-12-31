
import { Resend } from 'resend'
import dotenv from 'dotenv'
dotenv.config({
    quiet: true
})

const resend = new Resend(process.env.RESEND_API_KEY);

const sendEmail = ({ toEmail, subject, html }) => {

    const apiKey = process.env.RESEND_API_KEY
    const SMTP_USER = process.env.SMTP_USER
    if (!apiKey) {
        throw new Error(`Api key is missing`)
    }

    if (!SMTP_USER) {
        throw new Error(`MAIL from is missing`)
    }

    resend.emails.send({
        from: SMTP_USER,
        to: toEmail,
        subject: subject,
        html: html
    })

}

export const sendOTPEmailFun = (OTP, toEmail) => {
    console.log('OTP', OTP)
    console.log('email', toEmail)

    if (!OTP || !toEmail) {
        throw new Error(`Reciepent Email or OTP required!`)
    }

    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>

        <body style="
            margin:0;
            padding:30px 15px;
            font-family:Arial,Helvetica,sans-serif;
            background:#f8fafc;
        ">

            <div style="
                max-width:520px;
                margin:auto;
                background:#ffffff;
                border-radius:16px;
                overflow:hidden;
                border:1px solid #e2e8f0;
            ">

                <div style="
                    background:linear-gradient(135deg,#312e81,#6366f1,#7c3aed);
                    padding:35px 20px;
                    text-align:center;
                    color:white;
                ">
                    <h1 style="margin:0;font-size:30px;">
                        Social<span style="color:#c4b5fd;">AI</span>
                    </h1>
                    <p>Create. Connect. Grow.</p>
                </div>

                <div style="padding:35px 30px;text-align:center;">

                    <div style="
                        width:65px;
                        height:65px;
                        margin:0 auto 20px;
                        background:#eef2ff;
                        border-radius:50%;
                        line-height:65px;
                        font-size:30px;
                    ">
                        🔐
                    </div>

                    <h2 style="color:#0f172a;">
                        Reset Your Password
                    </h2>

                    <p style="
                        color:#64748b;
                        font-size:15px;
                        line-height:25px;
                    ">
                        We received a request to reset your SocialAI
                        account password. Use the verification code
                        below to continue.
                    </p>

                    <div style="
                        background:#f5f3ff;
                        padding:25px 15px;
                        border:1px dashed #818cf8;
                        border-radius:12px;
                    ">

                        <p style="
                            color:#6366f1;
                            font-size:13px;
                            font-weight:bold;
                            letter-spacing:2px;
                        ">
                            YOUR VERIFICATION CODE
                        </p>

                        <h1 style="
                            color:#4338ca;
                            font-size:36px;
                            letter-spacing:10px;
                            margin:0;
                        ">
                            ${OTP}
                        </h1>

                        <p style="color:#7c3aed;font-size:13px;">
                            This code expires in 5 minutes.
                        </p>

                    </div>

                    <p style="
                        color:#64748b;
                        font-size:13px;
                        line-height:22px;
                        margin-top:25px;
                    ">
                        If you did not request a password reset,
                        you can safely ignore this email.
                    </p>

                    <p style="
                        color:#64748b;
                        font-size:13px;
                    ">
                        Never share this verification code with anyone.
                    </p>

                    <p style="color:#334155;margin-top:30px;">
                        Best regards,<br>
                        <b style="color:#4f46e5;">
                            The SocialAI Team
                        </b>
                    </p>

                </div>

                <div style="
                    padding:22px 15px;
                    background:#f8fafc;
                    text-align:center;
                    border-top:1px solid #e2e8f0;
                ">
                    <p style="color:#64748b;font-size:12px;">
                        Manage your social media presence smarter with SocialAI.
                    </p>

                    <p style="color:#94a3b8;font-size:12px;">
                        Automated email. Please do not reply.
                    </p>

                    <p style="color:#94a3b8;font-size:12px;">
                        &copy; ${new Date().getFullYear()} SocialAI.
                        All rights reserved.
                    </p>
                </div>

            </div>

        </body>
        </html>
    `;

    return sendEmail({ toEmail, subject: "Reset Your Password - SocialAI", html })
}
