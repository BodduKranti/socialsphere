
import { useForm } from "react-hook-form";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Mail } from "lucide-react";
import { Link } from "react-router";
import AuthLayout from "../../../components/layout/AuthLayout";
import InputField from "../../../components/ui/InputField";
import Button from "../../../components/ui/Button";
import { userGoogleLogin, useUserLogin } from "../../../hooks/userHook";
import { AuthUser } from "../../../utils/AuthContext";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from "../../../Firebase/Firebase";



const loginSchema = z.object({
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(8, "Minimum 8 characters required"),
    rememberMe: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const Login = () => {
    const [loading, setLoading] = useState(false);
    const [loadergoogle, setLoadergoogle] = useState<boolean>(false)
    const { setToken } = AuthUser()

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: "",
            password: "",
            rememberMe: false,
        },
    });

    const loginFun = useUserLogin()

    const onSubmit = async (data: LoginFormValues) => {
        try {
            setLoading(true);

            console.log("Login data:", data);
            loginFun.mutate(data, {
                onSuccess: (data: any) => {
                    console.log('login data', data)
                    setLoading(false)
                    localStorage.setItem('accessToken', data?.token)
                    setToken(data?.token)
                },
                onError: (error: any) => {
                    console.log(error?.response?.data?.message || 'Something went wrong')
                    setLoading(false)
                }
            })
            // TODO: Connect your login API here.
            // await authApi.login(data);

        } catch (error) {
            console.error("Login failed:", error);
            setLoading(false)
        }
    };


    const googleLoginfun = userGoogleLogin()

    const googleLogin = async () => {
        setLoadergoogle(true)

        const provider = new GoogleAuthProvider()
        const result: any = await signInWithPopup(auth, provider)
        console.log('login result', result)
        const { user } = result
        console.log('user', user)

        //  const { name, email, avtar } = req.body
        const payload = {
            name: user?.displayName || '',
            email: user?.email || '',
            avatar: user?.photoURL || ''
        }

        googleLoginfun.mutate(payload, {
            onSuccess: (data: any) => {
                console.log('user google data', data)
                setLoadergoogle(false)
                localStorage.setItem('accessToken', data?.token)
                setToken(data?.token)
            },
            onError: (error: any) => {
                console.log(error?.response?.data?.message)
                setLoadergoogle(false)

            }
        })

    }

    return (
        <AuthLayout
            title="Welcome back"
            subtitle="Enter your credentials to access your account."
        >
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

                <div>


                    <InputField
                        label="Password"
                        type="password"
                        placeholder="Enter your password"
                        registration={register("password")}
                        error={errors.password?.message}
                        requiredMark
                    />
                    <div className="mb-1.5 flex justify-end mt-1">
                        <Link
                            to="/forgot-password"
                            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                            Forgot password?
                        </Link>
                    </div>
                </div>

                {/* <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                    <input
                        type="checkbox"
                        {...register("rememberMe")}
                        className="h-4 w-4 accent-indigo-600"
                    />
                    Remember me
                </label> */}

                <Button
                    type="submit"
                    loading={loading}
                    fullWidth
                >
                    Sign in
                </Button>

                <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-200" />
                    </div>
                    <div className="relative flex justify-center">
                        <span className="bg-slate-50 px-3 text-xs text-slate-400">
                            OR CONTINUE WITH
                        </span>
                    </div>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    fullWidth
                    loading={loadergoogle}
                    onClick={googleLogin}
                >
                    <span className="font-bold text-lg">G</span>
                    Continue with Google
                </Button>

                <p className="text-center text-sm text-slate-500">
                    Don't have an account?{" "}
                    <Link
                        to="/register"
                        className="font-semibold text-indigo-600 hover:underline"
                    >
                        Create account
                    </Link>
                </p>
            </form>
        </AuthLayout>
    );
};

export default Login;
