
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react"
import Button from "../../../components/ui/Button";
import { Link } from "react-router";


interface props {
    length?: number,
    email?: string,
    onBack: () => void,
    onResend: () => void,
    onVerify: (values?: string) => void,
    loading?: boolean,
    setLoading: Dispatch<SetStateAction<boolean>>
}

const VerifyOTP = ({
    length = 6,
    email,
    onBack,
    onResend,
    onVerify,
    setLoading,
    loading
}: props) => {
    const [digits, setDigits] = useState(Array(length).fill(""));
    const [error, setError] = useState<string>("");

    const [seconds, setSeconds] = useState(30);
    const refs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => { refs.current[0]?.focus(); }, []);


    useEffect(() => {
        if (seconds <= 0) return
        const t = setTimeout(() => setSeconds((prev) => prev - 1), 1000)
        return () => clearTimeout(t)
    }, [seconds])

    function setAt(i: any, value: any) {
        setDigits((d) => d.map((x, idx) => (idx === i ? value : x)));
    }


    function handleChange(i: any, e: any) {
        const v = e.target.value.replace(/\D/g, "").slice(-1);
        setAt(i, v);
        if (v && i < length - 1) refs.current[i + 1]?.focus();
    }

    function handleKeyDown(i: any, e: any) {
        if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
        if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
        if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
    }

    function handlePaste(e: any) {
        const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
        if (!text) return;
        e.preventDefault();
        setDigits(Array.from({ length }, (_, i) => text[i] || ""));
        refs.current[Math.min(text.length, length - 1)]?.focus();
    }

    async function handleSubmit(e: any) {
        e.preventDefault();
        const code = digits.join("");
        if (code.length < length) return setError(`Enter the ${length}-digit code.`);
        setError("");
        setLoading(true);
        try {
            await onVerify(code);
        } catch (err: any) {
            setError(err.message || "Invalid or expired code.");
        } finally {
            setLoading(false);
        }
    }

    const handleResend = async () => {
        try {
            await onResend();
            setDigits(Array(length).fill(""));
            setError("");
            setSeconds(30);
            refs.current[0]?.focus();
        } catch (err: any) {
            setError(err.message || "Could not resend the code.");
        }
    }


    return (
        <div className="w-full">
            <section className="pane p-in flex flex-col items-center justify-center px-8 text-center md:px-0">
                <div className="flex w-full max-w-110 flex-col items-center px-4">

                    <h2>OTP Verification</h2>
                    <p>{`We sent a ${length}-digit code to your ${email}`}</p>
                    <button
                        type="button"
                        onClick={onBack}
                        className="text-indigo-600  underline cursor-pointer my-4 bg-transparent border-0"
                    >
                        Change Email
                    </button>
                    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
                        <fieldset className="flex justify-center gap-2 border-0 p-0 m-0" onPaste={handlePaste}>
                            <legend className="sr-only">One-time verification code</legend>
                            {digits.map((d, i) => (
                                <input
                                    key={i}
                                    ref={(el) => {
                                        refs.current[i] = el;
                                    }}
                                    value={d}
                                    onChange={(e: any) => handleChange(i, e)}
                                    onKeyDown={(e: any) => handleKeyDown(i, e)}
                                    inputMode="numeric"
                                    autoComplete={i === 0 ? "one-time-code" : "off"}
                                    maxLength={1}
                                    aria-label={`Digit ${i + 1} of ${length}`}
                                    aria-invalid={Boolean(error)}
                                    className="h-12 w-11 rounded-xl bg-slate-100 text-center text-xl font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-600"
                                />
                            ))}
                        </fieldset>

                        <p role="alert" className="min-h-5 text-sm text-red-600">{error}</p>

                        <Button
                            type="submit"
                            fullWidth
                            loading={loading}
                        >
                            {loading ? <div aria-label="Verifying" className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" /> : "Verify"}
                        </Button>


                        <div className="text-sm text-slate-600">
                            {seconds > 0 ? (
                                <p>Resend code in {seconds}s</p>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleResend}
                                    className="text-indigo-600  underline cursor-pointer bg-transparent border-0"
                                >
                                    Resend code
                                </button>
                            )}
                        </div>
                    </form>

                    <p className="md:hidden text-xs flex justify-end py-2 gap-2 items-center">
                        Back to
                        <Link className="text-[#FF6B06] underline" to={'/login'}>
                            Sign In
                        </Link>
                    </p>

                </div>
            </section>
        </div>
    )
}

export default VerifyOTP