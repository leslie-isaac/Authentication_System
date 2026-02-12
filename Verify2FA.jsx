import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import Button from '../components/Button';
import Input from '../components/Input';
import Card from '../components/Card';

const Verify2FA = () => {
    const [otp, setOtp] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { verify2FA } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await verify2FA(otp);
            navigate('/dashboard');
        } catch (err) {
            console.error(err);
            setError('Invalid code. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="full-screen">
            <Card className="fade-in">
                <h2 className="text-center mb-4 text-xl font-bold">Two-Factor Authentication</h2>
                <p className="text-center text-gray-400 mb-4 text-sm">
                    Enter the 6-digit code from your authenticator app.
                </p>
                <form onSubmit={handleSubmit}>
                    <Input
                        label="OTP Code"
                        type="text"
                        id="otp"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="000000"
                        maxLength="6"
                        required
                        autoComplete="one-time-code"
                        className="text-center text-2xl tracking-widest"
                    />
                    {error && <p className="error-message mb-4 text-center">{error}</p>}
                    <Button type="submit" isLoading={loading} className="mt-4">
                        Verify
                    </Button>
                </form>
            </Card>
        </div>
    );
};

export default Verify2FA;
