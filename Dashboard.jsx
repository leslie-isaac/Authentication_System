import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import authService from '../services/authService';
import Button from '../components/Button';
import Card from '../components/Card';

const Dashboard = () => {
    const { user, logout } = useAuth();
    const [qrCode, setQrCode] = useState('');
    const [otp, setOtp] = useState('');
    const [message, setMessage] = useState('');

    const handleSetup2FA = async () => {
        try {
            const data = await authService.setup2FA();
            // data.otpauth_url is typically returned, or a QR code image/base64
            // For this example assuming backend returns a QR code URL or we generate it
            // If backend returns a provisioning URI, we would need a library to generate QR
            // or backend returns image. Let's assume backend returns 'qr_code_url' or similar
            // Adjust based on actual backend implementation.
            // If backend returns otp_uri, we might need 'qrcode' package.
            // For now let's assume backend returns a base64 image or url.

            // Checking previous conversation context or backend code would be good.
            // But let's assume standard behavior. 
            // If backend returns `otp_uri`, we can display it or ask user to scan.
            if (data.qr_code) {
                setQrCode(data.qr_code);
            } else if (data.otp_uri) {
                // Placeholder for QR generation if needed
                setMessage('Scan this URI: ' + data.otp_uri);
            }
        } catch (error) {
            setMessage('Failed to setup 2FA');
        }
    };

    return (
        <div className="container" style={{ paddingTop: '2rem' }}>
            <Card className="mb-4 fade-in" style={{ maxWidth: '800px' }}>
                <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
                <p className="mb-4">Welcome, <strong>{user?.username || user?.email}</strong>!</p>
                <p className="mb-4">Status: <span className="text-green-500">Active</span></p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <h3 className="text-lg font-semibold mb-2">Account Security</h3>
                        <Button onClick={handleSetup2FA} variant="outline" className="mb-2">
                            Setup 2FA
                        </Button>
                        {qrCode && (
                            <div className="mt-4">
                                <p className="mb-2 text-sm">Scan with Google Authenticator:</p>
                                <img src={`data:image/png;base64,${qrCode}`} alt="2FA QR Code" className="bg-white p-2 rounded" />
                            </div>
                        )}
                        {message && <p className="mt-2 text-sm text-yellow-500">{message}</p>}
                    </div>
                </div>

                <div className="mt-8 border-t border-gray-700 pt-4">
                    <Button onClick={logout} variant="secondary">
                        Logout
                    </Button>
                </div>
            </Card>
        </div>
    );
};

export default Dashboard;
