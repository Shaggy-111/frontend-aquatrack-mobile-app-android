import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    TextInput,
    SafeAreaView,
    StatusBar,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Modal,
    ActivityIndicator,
} from 'react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../App';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Import AsyncStorage

const BASE_URL = 'https://aquatrack-backend.fly.dev';

const PartnerScreen = () => {
    const navigation = useNavigation<NavigationProp<RootStackParamList>>();

    // State for login form fields and UI feedback
    const [loginEmail, setLoginEmail] = useState<string>('');
    const [loginPassword, setLoginPassword] = useState<string>('');
    const [isErrorModalVisible, setIsErrorModalVisible] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(false);

    // Function to show the error modal
    const showErrorModal = (message: string) => {
        setErrorMessage(message);
        setIsErrorModalVisible(true);
    };

    /**
     * Handles the login button press.
     * This function now handles the full authentication flow:
     * 1. Validates user input.
     * 2. Calls the API to authenticate the user.
     * 3. Upon successful login, it saves the received authentication token.
     * 4. Navigates the user to the PartnerDashboard.
     */
    const handleLogin = async () => {
        if (!loginEmail || !loginPassword) {
            showErrorModal('Login failed: All fields are mandatory.');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(loginEmail)) {
            showErrorModal('Login failed: Invalid email format.');
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(`${BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: loginEmail,
                    password: loginPassword,
                    role: 'partner',
                }),
            });

            const responseData = await response.json();

            if (response.ok) {
                // FIX: Check for 'user_role' instead of 'role' and make it case-insensitive
                if (!responseData || !responseData.user_role || responseData.user_role.toLowerCase() !== 'partner') {
                    showErrorModal('You are not authorized to log in as a partner.');
                    return;
                }
                
                // IMPORTANT: Extract and save the token for future authenticated requests.
                // The API response should include a token. You'll need to adjust this
                // based on the actual structure of your backend's response.
                const token = responseData.access_token; // Assuming the token is named 'access_token'
                if (token) {
                    await AsyncStorage.setItem('partner_token', token);
                    console.log('Token saved successfully!');
                } else {
                    console.error('Login successful, but no token received.');
                }
                
                navigation.navigate('PartnerDashboard');
            } else {
                let errorDetail = responseData.detail || 'Invalid credentials or an unknown error occurred.';
                
                if (typeof errorDetail === 'object') {
                    errorDetail = JSON.stringify(errorDetail);
                }

                showErrorModal(errorDetail);
            }
        } catch (error) {
            console.error('Login Error:', error);
            showErrorModal('Something went wrong. Please check your network connection.');
        } finally {
            setIsLoading(false);
        }
    };

    // The function to navigate to the ForgotPassword screen
    const handleForgotPassword = () => {
        navigation.navigate('ForgotPassword', { userType: 'Partner' });
    };

    // Custom EyeIcon component for password visibility
    const EyeIcon = ({ isVisible, onPress }: { isVisible: boolean; onPress: () => void }) => (
        <TouchableOpacity onPress={onPress} style={styles.eyeIcon}>
            <Text style={{ color: '#A9A9A9' }}>{isVisible ? '🙈' : '👁️'}</Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar barStyle="dark-content" />
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    <View style={styles.formContainer}>
                        <Text style={styles.label}>Email</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="contact@dscode.com"
                            value={loginEmail}
                            onChangeText={setLoginEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />

                        <Text style={styles.label}>Password</Text>
                        <View style={styles.passwordContainer}>
                            <TextInput
                                style={styles.passwordInput}
                                placeholder="Password"
                                value={loginPassword}
                                onChangeText={setLoginPassword}
                                secureTextEntry={!showPassword}
                            />
                            <EyeIcon isVisible={showPassword} onPress={() => setShowPassword(!showPassword)} />
                        </View>

                        <View style={styles.forgotPasswordContainer}>
                            <Text style={styles.errorText}></Text>
                            <TouchableOpacity style={styles.forgotPasswordButton} onPress={handleForgotPassword}>
                                <Text style={styles.forgotPasswordText}>Forgot password?</Text>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            style={styles.continueButton}
                            onPress={handleLogin}
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text style={styles.continueButtonText}>Log in</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Error Modal */}
            <Modal
                visible={isErrorModalVisible}
                animationType="fade"
                transparent={true}
                onRequestClose={() => setIsErrorModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.errorModalContent}>
                        <Text style={styles.errorModalTitle}>Error</Text>
                        <Text style={styles.errorModalMessage}>{errorMessage}</Text>
                        <TouchableOpacity
                            style={styles.errorModalButton}
                            onPress={() => setIsErrorModalVisible(false)}
                        >
                            <Text style={styles.errorModalButtonText}>OK</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    container: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingBottom: 20,
        justifyContent: 'center',
    },
    formContainer: {
        width: '100%',
        padding: 20,
        backgroundColor: '#fff',
        borderRadius: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
    },
    label: {
        fontSize: 16,
        color: '#333',
        marginBottom: 5,
        fontWeight: 'bold',
    },
    input: {
        borderWidth: 1,
        borderColor: '#E6E6E6',
        borderRadius: 8,
        padding: 15,
        fontSize: 16,
        marginBottom: 20,
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E6E6E6',
        borderRadius: 8,
        padding: 10,
        marginBottom: 10,
    },
    passwordInput: {
        flex: 1,
        fontSize: 16,
    },
    eyeIcon: {
        padding: 5,
    },
    continueButton: {
        backgroundColor: '#007BFF',
        borderRadius: 50,
        paddingVertical: 15,
        alignItems: 'center',
        marginTop: 20,
        width: '100%',
    },
    continueButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    forgotPasswordButton: {
        alignSelf: 'flex-end',
        marginBottom: 10,
    },
    forgotPasswordText: {
        color: '#007BFF',
        fontWeight: 'bold',
        fontSize: 14,
    },
    errorText: {
        color: 'red',
        marginBottom: 10,
        textAlign: 'center',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    errorModalContent: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 20,
        width: '80%',
        alignItems: 'center',
    },
    errorModalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    errorModalMessage: {
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 20,
    },
    errorModalButton: {
        backgroundColor: '#007BFF',
        borderRadius: 8,
        paddingVertical: 10,
        paddingHorizontal: 20,
    },
    errorModalButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    forgotPasswordContainer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginBottom: 20,
    },
});

export default PartnerScreen;