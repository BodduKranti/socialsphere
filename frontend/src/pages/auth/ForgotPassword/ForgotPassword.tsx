
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import AuthLayout from "../../../components/layout/AuthLayout";
import Button from "../../../components/ui/Button";
import InputField from "../../../components/ui/InputField";
import { Link, useNavigate } from "react-router";
import { useUserChangePassword, useUserSendOTP, useUserVerifyOTP } from "../../../hooks/userHook";
import VerifyOTP from "./VerifyOTP";
import ChangePassword from "./ChangePassword";


const forgotSchema = z.object({
    email: z.string().email("Enter a valid email address"),
});

type ForgotFormValues = z.infer<typeof forgotSchema>;

const ForgotPassword = () => {
    const navigate = useNavigate()
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [verifyloading, setVerifyloading] = useState<boolean>(false)
    const [passwordloading, setPasswordloading] = useState<boolean>(false)
    const {
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<ForgotFormValues>({
        resolver: zodResolver(forgotSchema),
    });
    const email = watch("email");

    const [steps, setSteps] = useState<string>('email')

    const sendOTPemailfun = useUserSendOTP()

    const onSubmit = async (data: ForgotFormValues) => {
        try {
            setLoading(true);

            console.log("Reset password email:", data.email);
            sendOTPemailfun.mutate(data, {
                onSuccess: (data) => {
                    console.log('data', data)
                    setLoading(false)
                    setSteps('verifyOTP')
                    setSubmitted(true);
                },
                onError: (error: any) => {
                    console.log(error?.response?.data?.message)
                    setLoading(false)
                }
            })

        } catch (error) {
            console.error("Reset request failed:", error);
        }
    };



    const onBack = () => {
        setSteps('email')
    }

    const onResend = async () => {
        try {
            setLoading(true);

            console.log("Reset password email:", email);
            sendOTPemailfun.mutate({ email }, {
                onSuccess: (data) => {
                    console.log('data', data)
                    setLoading(false)
                    setSteps('verifyOTP')
                    setSubmitted(true);
                },
                onError: (error: any) => {
                    console.log(error?.response?.data?.message)
                    setLoading(false)
                }
            })

        } catch (error) {
            console.error("Reset request failed:", error);
        }
    };

    const verifyOTPfun = useUserVerifyOTP()

    const onVerify = async (otpCode: any) => {
        console.log('code', otpCode)

        try {
            setVerifyloading(true)
            verifyOTPfun.mutate({
                OTP: otpCode,
                email
            }, {
                onSuccess: () => {
                    setVerifyloading(false)
                    setSteps('cnfPwd')
                },
                onError: (error: any) => {
                    console.log(error?.response?.data?.message)
                }
            })

        } catch (error: any) {
            setVerifyloading(false)
            // toast.error(error?.response?.data?.message)
            setSteps('verifyOTP')
        }
    }

    const changePasswordFun = useUserChangePassword()

    const changePassword = async (values: any) => {
        console.log('password', values?.password)
        try {

            if (values?.password !== values?.confirmPassword) {
                // toast.error(`Passord and Confirm Password not matched~`)
                console.log(`Passord and Confirm Password not matched~`)
                return
            }
            setPasswordloading(true)
            changePasswordFun.mutate({ password: values?.password, email }, {
                onSuccess: () => {
                    console.log(`Successfully changed password`)
                    setPasswordloading(false)
                    navigate('/login')
                },

                onError: (error: any) => {
                    console.log(error?.response.data?.message)
                }
            })
            // const res = await ApiRequest(`auth/change-password`, 'POST', { password: values?.password, email })
            // toast.success(`Successfully changed password`)

            // router.push('/login')
        } catch (error: any) {
            // toast.error(error?.response?.data?.message)
            setPasswordloading(false)
        }
    }

    return (
        <AuthLayout
            title={
                submitted
                    ? "Check your email"
                    : "Forgot password?"
            }
            subtitle={
                submitted
                    ? "If an account exists for this email, you will receive password reset instructions."
                    : "No worries! Enter your email and we'll send you a reset link."
            }
        >
            {/* {submitted ? (
                <div className="space-y-6">
                    <div className="flex justify-center">
                        <div className="rounded-full bg-green-50 p-5">
                            <CheckCircle
                                size={40}
                                className="text-green-600"
                            />
                        </div>
                    </div>

                    <Button
                        fullWidth
                        onClick={() => setSubmitted(false)}
                    >
                        Try another email
                    </Button>
                </div>
            ) : (
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-5"
                >
                    <InputField
                        label="Email address"
                        type="email"
                        placeholder="you@example.com"
                        registration={register("email")}
                        error={errors.email?.message}
                        requiredMark
                        leftIcon={<Mail size={18} />}
                    />

                    <Button
                        type="submit"
                        fullWidth
                        loading={loading}
                    >
                        Send reset link
                    </Button>
                </form>
            )} */}
            {
                steps === 'email' && <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-5"
                >
                    <InputField
                        label="Email address"
                        type="email"
                        placeholder="you@example.com"
                        registration={register("email")}
                        error={errors.email?.message}
                        requiredMark
                        leftIcon={<Mail size={18} />}
                    />

                    <Button
                        type="submit"
                        fullWidth
                        loading={loading}
                    >
                        Send Email
                    </Button>
                </form>
            }

            {
                steps === 'verifyOTP' &&
                <VerifyOTP
                    email={email}
                    onBack={onBack}
                    length={6}
                    onResend={onResend}
                    onVerify={onVerify}
                    loading={verifyloading}
                    setLoading={setVerifyloading}
                />
            }

            {steps === 'cnfPwd' && <ChangePassword
                changePassword={changePassword}
                loading={passwordloading}
            />}



            <p className="mt-7 text-center text-sm">
                <Link
                    to="/login"
                    className="font-semibold text-indigo-600 hover:underline"
                >
                    ← Back to login
                </Link>
            </p>
        </AuthLayout>
    );
};

export default ForgotPassword;
