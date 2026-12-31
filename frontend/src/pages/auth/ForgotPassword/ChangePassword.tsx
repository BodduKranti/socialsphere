import { useForm } from 'react-hook-form'
import InputField from '../../../components/ui/InputField'
import Button from '../../../components/ui/Button'

type props = {
    changePassword: (password?: any) => void,
    loading: boolean
}


const ChangePassword = ({ changePassword, loading }: props) => {
    const { register, handleSubmit, formState: { errors } } = useForm({
        defaultValues: {
            password: '',
            confirmPassword: ''
        }
    })
    return (
        <form onSubmit={handleSubmit(changePassword)} className='flex flex-col gap-4'>
            <InputField
                label="New Password"
                type="password"
                placeholder="New Password"
                registration={register("password", { required: "Password is required", minLength: { value: 6, message: "Password must be at least 6 characters" } })}
                error={errors.password?.message}
                requiredMark
            />
            <InputField
                label="Confirm Password"
                type="password"
                placeholder="Confirm Password"
                registration={register("confirmPassword", { required: "Confirm Password is required", minLength: { value: 6, message: "Confirm Password must be at least 6 characters" } })}
                error={errors.confirmPassword?.message}
                requiredMark
            />



            <Button
                type="submit"
                fullWidth
                loading={loading}
            >
                {loading ? `process..` : 'Change Password'}
            </Button>
        </form>
    )
}

export default ChangePassword