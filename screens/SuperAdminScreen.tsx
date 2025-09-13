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
    Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../App';

const SuperAdminLoginScreen = () => {
    const navigation = useNavigation<NavigationProp<RootStackParamList>>();

    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // --- Login Logic with API Call ---
    const handleLogin = async () => {
        setErrorMessage('');
        setIsLoading(true);

        // Basic validation
        if (!loginEmail || !loginPassword) {
            setErrorMessage('Please enter both email and password.');
            setIsLoading(false);
            return;
        }

        try {
            const backendUrl = 'https://aquatrack-backend.fly.dev/auth/login';

            const response = await fetch(backendUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: loginEmail,
                    password: loginPassword,
                    role: 'superadmin',
                }),
            });

            const data = await response.json();

            if (response.ok) {
                // Successful login
                const token = data.access_token;
                
                // --- THIS IS THE KEY FIX ---
                // Change the key to 'userToken' to match the dashboard retrieval logic
                await AsyncStorage.setItem('userToken', token);
                
                console.log('Login successful! Token stored with key "userToken"');
                
                // Navigate to the dashboard
                navigation.navigate('SuperAdminDashboard');
            } else {
                // Login failed - show the error message from the backend
                const detailMessage = data.detail || 'Login failed. Please check your credentials.';
                setErrorMessage(detailMessage);
                console.error('Login failed:', detailMessage);
                Alert.alert('Login Failed', detailMessage);
            }
        } catch (error) {
            console.error('Network or API error:', error);
            setErrorMessage('A network error occurred. Please try again later.');
            Alert.alert('Error', 'A network error occurred. Please try again later.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleForgotPassword = () => {
        navigation.navigate('ForgotPassword', { userType: 'SuperAdmin' });
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar barStyle="dark-content" />
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    <View style={styles.formContainer}>
                        <Text style={styles.header}>Super Admin Login</Text>
                        <Text style={styles.label}>Your Email</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="superadmin@aqua.com"
                            value={loginEmail}
                            onChangeText={setLoginEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            editable={!isLoading}
                        />
                        <Text style={styles.label}>Password</Text>
                        <View style={styles.passwordContainer}>
                            <TextInput
                                style={styles.passwordInput}
                                placeholder="Password"
                                value={loginPassword}
                                onChangeText={setLoginPassword}
                                secureTextEntry={true}
                                editable={!isLoading}
                            />
                        </View>
                        <View style={styles.forgotPasswordContainer}>
                            {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
                            <TouchableOpacity onPress={handleForgotPassword}>
                                <Text style={styles.forgotPasswordText}>Forgot password?</Text>
                            </TouchableOpacity>
                        </View>
                        <TouchableOpacity 
                            style={[styles.continueButton, isLoading && styles.disabledButton]} 
                            onPress={handleLogin}
                            disabled={isLoading}
                        >
                            <Text style={styles.continueButtonText}>
                                {isLoading ? 'Logging in...' : 'Continue'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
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
        justifyContent: 'center',
    },
    header: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 30,
        textAlign: 'center',
    },
    formContainer: {
        width: '100%',
        padding: 20,
        borderRadius: 10,
        backgroundColor: '#f9f9f9',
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
    forgotPasswordContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    errorText: {
        color: '#FF0000',
        fontSize: 14,
    },
    forgotPasswordText: {
        color: '#007BFF',
        textDecorationLine: 'underline',
    },
    continueButton: {
        backgroundColor: '#007BFF',
        borderRadius: 50,
        paddingVertical: 15,
        alignItems: 'center',
        marginTop: 20,
    },
    disabledButton: {
        backgroundColor: '#a3d1ff',
    },
    continueButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default SuperAdminLoginScreen;