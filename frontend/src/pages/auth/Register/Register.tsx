
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router";
import AuthLayout from "../../../components/layout/AuthLayout";
import InputField from "../../../components/ui/InputField";
import Button from "../../../components/ui/Button";
import { useUserRegister } from "../../../hooks/userHook";

const registerSchema = z.object({
    name: z.string().min(3, "Name must be at least 3 characters"),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(8, "Minimum 8 characters required"),
    confirmPassword: z.string(),
}).refine(
    (data) => data.password === data.confirmPassword,
    {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    }
);

type RegisterFormValues = z.infer<typeof registerSchema>;

const Register = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterFormValues>({
        resolver: zodResolver(registerSchema),
    });

    const registerfun = useUserRegister()

    const onSubmit = async (data: RegisterFormValues) => {
        try {
            setLoading(true);

            console.log("Register data:", data);
            const payload = {
                email: data?.email,
                name: data?.name,
                password: data?.password
            }
            registerfun.mutate(payload, {
                onSuccess: () => {
                    navigate("/login");
                    setLoading(false)
                },
                onError: (error: any) => {
                    console.log(error?.response?.data?.message || 'Something went wrong')
                    setLoading(false)

                }
            })
            // TODO: Connect registration API.


        } catch (error) {
            console.error("Registration failed:", error);
            setLoading(false)
        }
    };

    return (
        <AuthLayout
            title="Create your account"
            subtitle="Start growing your social media presence today."
        >
            <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-4"
            >
                <InputField
                    label="Full name"
                    placeholder="Enter your full name"
                    registration={register("name")}
                    error={errors.name?.message}
                    requiredMark
                />

                <InputField
                    label="Email address"
                    type="email"
                    placeholder="you@example.com"
                    registration={register("email")}
                    error={errors.email?.message}
                    requiredMark
                />

                <InputField
                    label="Password"
                    type="password"
                    placeholder="Create a password"
                    registration={register("password")}
                    error={errors.password?.message}
                    requiredMark
                />

                <InputField
                    label="Confirm password"
                    type="password"
                    placeholder="Confirm your password"
                    registration={register("confirmPassword")}
                    error={errors.confirmPassword?.message}
                    requiredMark
                />



                <Button
                    type="submit"
                    loading={loading}
                    fullWidth
                    disabled={loading}
                >
                    {loading ? 'Registering...' : 'Create account'}
                </Button>

                <p className="text-center text-sm text-slate-500">
                    Already have an account?{" "}
                    <Link
                        to="/login"
                        className="font-semibold text-indigo-600 hover:underline"
                    >
                        Sign in
                    </Link>
                </p>
            </form>
        </AuthLayout>
    );
};

export default Register;
