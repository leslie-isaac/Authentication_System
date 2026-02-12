import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import Button from '../components/Button';
import Input from '../components/Input';
import Card from '../components/Card';

const Register = () => {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (formData.password !== formData.confirmPassword) {
            return setError('Passwords do not match');
        }
        setError('');
        setLoading(true);
        try {
            await register({
                username: formData.username,
                email: formData.email,
                password: formData.password
            });
            navigate('/login');
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.detail || JSON.stringify(err.response?.data) || 'Failed to register.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="full-screen">
            <Card className="fade-in">
                <h2 className="text-center mb-4 text-2xl font-bold">Create Account</h2>
                <form onSubmit={handleSubmit}>
                    <Input
                        label="Username"
                        type="text"
                        id="username"
                        value={formData.username}
                        onChange={handleChange}
                        required
                        autoComplete="username"
                    />
                    <Input
                        label="Email"
                        type="email"
                        id="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        autoComplete="email"
                    />
                    <Input
                        label="Password"
                        type="password"
                        id="password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        autoComplete="new-password"
                    />
                    <Input
                        label="Confirm Password"
                        type="password"
                        id="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                        autoComplete="new-password"
                    />
                    {error && <p className="error-message mb-4 text-center">{error}</p>}
                    <Button type="submit" isLoading={loading} className="mt-4">
                        Sign Up
                    </Button>
                </form>
                <p className="mt-4 text-center text-sm text-gray-400">
                    Already have an account? <Link to="/login" className="text-blue-500 hover:underline">Sign in</Link>
                </p>
            </Card>
        </div>
    );
};

export default Register;
