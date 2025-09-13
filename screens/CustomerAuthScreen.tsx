import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useRoute, useNavigation, NavigationProp } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// NOTE: This type definition must match the screen names in your main navigator file.
// Based on your file name `CustomerDashboard.tsx`, the screen name should be `CustomerDashboard`.
export type RootStackParamList = {
  CustomerDashboard: undefined; // <-- FIXED: Use the correct PascalCase screen name
  // Add other screens here as needed
  CustomerAuthScreen: undefined;
  OtpVerificationScreen: { otpFlowType: 'signup' | 'forgotPassword', mobileNumber?: string, email?: string };
  ResetNewPasswordScreen: { email: string };
  ResetPasswordInitiateScreen: undefined;
};

// Use this type for the navigation prop
type AuthScreenNavigationProp = NavigationProp<RootStackParamList, 'CustomerAuthScreen'>;

// --- Reusable Components with Type Annotations ---
interface ErrorData {
  detail: string;
}

const getErrorMessage = (errorData: ErrorData | null): string => {
  if (errorData && typeof errorData.detail === 'string') {
    return errorData.detail;
  }
  return JSON.stringify(errorData, null, 2) || 'An unknown error occurred.';
};

interface OtpVerificationScreenProps {
  onOtpVerified: () => void;
  onBack: () => void;
  otpFlowType: 'signup' | 'forgotPassword';
  mobileNumber?: string;
  email?: string;
}

const OtpVerificationScreen = ({ onOtpVerified, onBack, otpFlowType, mobileNumber, email }: OtpVerificationScreenProps) => {
  const [otp, setOtp] = useState<string>('');
  const [isErrorModalVisible, setIsErrorModalVisible] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const showErrorModal = (message: string) => {
    setErrorMessage(message);
    setIsErrorModalVisible(true);
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      showErrorModal('Please enter a valid 6-digit OTP.');
      return;
    }

    setIsLoading(true);
    console.log('Verifying OTP:', otp, 'for flow:', otpFlowType);
    try {
      let apiUrl;
      const payload: { otp_code: string; email?: string; mobile_number?: string } = { otp_code: otp };

      if (otpFlowType === 'signup') {
        apiUrl = 'https://aquatrack-backend.fly.dev/auth/verify-signup-otp';
        if (email) payload.email = email;
        // if (mobileNumber) payload.mobile_number = mobileNumber; // Assuming OTP is email-based for customer signup
      } else if (otpFlowType === 'forgotPassword') {
        apiUrl = 'https://aquatrack-backend.fly.dev/auth/verify-forgot-password-otp';
        if (email) payload.email = email;
      } else {
        showErrorModal('Invalid OTP verification flow type.');
        setIsLoading(false);
        return;
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        onOtpVerified();
      } else {
        const errorText = await response.text();
        try {
          const errorData = JSON.parse(errorText);
          showErrorModal(`OTP verification failed: ${getErrorMessage(errorData)}`);
        } catch (jsonError) {
          console.error('Failed to parse JSON error response:', errorText);
          showErrorModal(`OTP verification failed. The server returned an error. Status code: ${response.status}`);
        }
      }
    } catch (error) {
      console.error('OTP verification API call failed:', error);
      showErrorModal('An error occurred while trying to connect to the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getTitle = (): string => {
    return otpFlowType === 'signup' ? 'Verify Your Email' : 'Verify Account';
  };

  const getInstructionText = (): string => {
    const emailPart = email ? `your email ${email}` : 'your registered email';
    const text = `A 6-digit OTP has been sent to ${emailPart}.`;
    return text;
  };

  return (
    <View style={styles.formContainer}>
      <Text style={styles.title}>{getTitle()}</Text>
      <Text style={styles.instructionText}>{getInstructionText()}</Text>
      <Text style={styles.label}>Enter OTP</Text>
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        placeholder="Enter 6-digit OTP"
        maxLength={6}
        value={otp}
        onChangeText={setOtp}
      />
      <TouchableOpacity style={styles.primaryButton} onPress={handleVerifyOtp} disabled={isLoading}>
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>Verify OTP</Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryTextButton} onPress={onBack}>
        <Text style={styles.secondaryTextButtonText}>← Back</Text>
      </TouchableOpacity>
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
            <TouchableOpacity style={styles.errorModalButton} onPress={() => setIsErrorModalVisible(false)}>
              <Text style={styles.errorModalButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

interface ResetNewPasswordScreenProps {
  onPasswordReset: () => void;
  onBack: () => void;
  email: string;
}

const ResetNewPasswordScreen = ({ onPasswordReset, onBack, email }: ResetNewPasswordScreenProps) => {
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState<boolean>(false);
  const [isErrorModalVisible, setIsErrorModalVisible] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const validatePassword = (password: string): boolean => {
    const re = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return re.test(password);
  };

  const showErrorModal = (message: string) => {
    setErrorMessage(message);
    setIsErrorModalVisible(true);
  };

  const handleSetNewPassword = async () => {
    if (!newPassword || !confirmNewPassword) {
      showErrorModal('All fields are mandatory.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showErrorModal('Passwords do not match.');
      return;
    }
    if (!validatePassword(newPassword)) {
      showErrorModal('Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('https://aquatrack-backend.fly.dev/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email,
          new_password: newPassword,
          confirm_new_password: confirmNewPassword,
        }),
      });

      if (response.ok) {
        onPasswordReset();
      } else {
        const errorText = await response.text();
        try {
          const errorData = JSON.parse(errorText);
          showErrorModal(`Failed to set new password: ${getErrorMessage(errorData)}`);
        } catch (jsonError) {
          console.error('Failed to parse JSON error response:', errorText);
          showErrorModal(`Failed to set new password. The server returned an error. Status code: ${response.status}`);
        }
      }
    } catch (error) {
      console.error('Password reset API call failed:', error);
      showErrorModal('An error occurred while trying to set the new password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  interface EyeIconProps {
    isVisible: boolean;
    onPress: () => void;
  }
  const EyeIcon = ({ isVisible, onPress }: EyeIconProps) => (
    <TouchableOpacity onPress={onPress} style={styles.eyeIcon}>
      <Text style={{ color: '#A9A9A9' }}>{isVisible ? '🙈' : '👁️'}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.formContainer}>
      <Text style={styles.title}>Set New Password</Text>
      <Text style={styles.instructionText}>Enter your new password below.</Text>
      <Text style={styles.label}>New Password</Text>
      <View style={styles.passwordInputContainer}>
        <TextInput
          style={styles.passwordInput}
          secureTextEntry={!showNewPassword}
          placeholder="New Password"
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <EyeIcon isVisible={showNewPassword} onPress={() => setShowNewPassword(!showNewPassword)} />
      </View>
      <Text style={styles.label}>Confirm New Password</Text>
      <View style={styles.passwordInputContainer}>
        <TextInput
          style={styles.passwordInput}
          secureTextEntry={!showConfirmNewPassword}
          placeholder="Confirm New Password"
          value={confirmNewPassword}
          onChangeText={setConfirmNewPassword}
        />
        <EyeIcon isVisible={showConfirmNewPassword} onPress={() => setShowConfirmNewPassword(!showConfirmNewPassword)} />
      </View>
      <TouchableOpacity style={styles.primaryButton} onPress={handleSetNewPassword} disabled={isLoading}>
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>Set New Password</Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryTextButton} onPress={onBack}>
        <Text style={styles.secondaryTextButtonText}>← Back to Login</Text>
      </TouchableOpacity>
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
            <TouchableOpacity style={styles.errorModalButton} onPress={() => setIsErrorModalVisible(false)}>
              <Text style={styles.errorModalButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

interface ResetPasswordInitiateScreenProps {
  onBackToLogin: () => void;
  onInitiateReset: (email: string) => void;
}

const ResetPasswordInitiateScreen = ({ onBackToLogin, onInitiateReset }: ResetPasswordInitiateScreenProps) => {
  const [email, setEmail] = useState<string>('');
  const [isErrorModalVisible, setIsErrorModalVisible] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const showErrorModal = (message: string) => {
    setErrorMessage(message);
    setIsErrorModalVisible(true);
  };

  const handleResetPassword = async () => {
    if (!email) {
      showErrorModal('Please enter your email address.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('https://aquatrack-backend.fly.dev/auth/request-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email,
          is_for_signup: false, // Ensure the correct flow type for forgot password
        }),
      });

      if (response.ok) {
        console.log('Sending password reset link/OTP to:', email);
        onInitiateReset(email);
      } else {
        const errorText = await response.text();
        try {
          const errorData = JSON.parse(errorText);
          showErrorModal(`Failed to send OTP: ${getErrorMessage(errorData)}`);
        } catch (jsonError) {
          console.error('Failed to parse JSON error response:', errorText);
          showErrorModal(`Failed to send OTP. The server returned an error. Status code: ${response.status}`);
        }
      }
    } catch (error) {
      console.error('API call failed:', error);
      showErrorModal('An error occurred while trying to connect to the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.formContainer}>
      <Text style={styles.title}>Reset Password</Text>
      <Text style={styles.instructionText}>Enter the email associated with your account and we'll send an OTP to reset your password.</Text>
      <Text style={styles.label}>Your Email</Text>
      <TextInput
        style={styles.input}
        keyboardType="email-address"
        placeholder="contact@dscode.com"
        placeholderTextColor="#999"
        value={email}
        onChangeText={setEmail}
      />
      <TouchableOpacity style={styles.primaryButton} onPress={handleResetPassword} disabled={isLoading}>
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>Send OTP</Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryTextButton} onPress={onBackToLogin}>
        <Text style={styles.secondaryTextButtonText}>← Back to Login</Text>
      </TouchableOpacity>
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
            <TouchableOpacity style={styles.errorModalButton} onPress={() => setIsErrorModalVisible(false)}>
              <Text style={styles.errorModalButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// --- The Main CustomerAuthScreen Component ---
const CustomerAuthScreen = () => {
  const route = useRoute();
  const navigation = useNavigation<AuthScreenNavigationProp>();
  const [role, setRole] = useState<string>("customer");

  type AuthScreenType = 'login' | 'signup' | 'otp' | 'resetPasswordInitiate' | 'resetNewPassword';
  const [currentScreen, setCurrentScreen] = useState<AuthScreenType>('login');
  const [otpFlowType, setOtpFlowType] = useState<'signup' | 'forgotPassword' | null>(null);

  interface DataForOtp {
    full_name?: string;
    email?: string;
    mobile_number?: string;
    password?: string;
    confirm_password?: string;
    role: string;
  }
  const [dataForOtp, setDataForOtp] = useState<DataForOtp | null>(null);

  // State for login form fields
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');

  // State for signup form fields
  const [signupFullName, setSignupFullName] = useState<string>('');
  const [signupEmail, setSignupEmail] = useState<string>('');
  const [signupPassword, setSignupPassword] = useState<string>('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState<string>('');
  const [signupMobileNumber, setSignupMobileNumber] = useState<string>('');

  // States for password visibility
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [showSignupPassword, setShowSignupPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  // States for the validation pop-up modal
  const [isErrorModalVisible, setIsErrorModalVisible] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // State for signup success modal
  const [isSuccessModalVisible, setIsSuccessModalVisible] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string>('');

  interface EyeIconProps {
    isVisible: boolean;
    onPress: () => void;
  }

  const EyeIcon = ({ isVisible, onPress }: EyeIconProps) => (
    <TouchableOpacity onPress={onPress} style={styles.eyeIcon}>
      <Text style={{ color: '#A9A9A9' }}>{isVisible ? '🙈' : '👁️'}</Text>
    </TouchableOpacity>
  );

  const validateEmail = (email: string): boolean => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  };

  const validateMobile = (mobile: string): boolean => {
    const re = /^[6-9]\d{9}$/;
    return re.test(mobile);
  };

  const validatePassword = (password: string): boolean => {
    const re = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return re.test(password);
  };

  const showErrorModal = (message: string) => {
    setErrorMessage(message);
    setIsErrorModalVisible(true);
  };

  const showSuccessModal = (message: string) => {
    setSuccessMessage(message);
    setIsSuccessModalVisible(true);
  };

  const handleLogin = async () => {
    // --- Validate required fields ---
    if (!loginEmail || !loginPassword) {
      showErrorModal('Login failed: All fields are mandatory.');
      return;
    }

    // --- Validate email format ---
    if (!validateEmail(loginEmail)) {
      showErrorModal('Login failed: Invalid email format.');
      return;
    }

    setIsLoading(true);

    try {
      // --- Prepare payload - ADDED 'role' field ---
      const payload = {
        email: loginEmail, // FIX: Changed 'username' to 'email' to match backend requirements
        password: loginPassword,
        role: 'customer',
      };

      console.log('Sending login payload:', payload);

      // --- API call - FIXED to use the specific customer login endpoint ---
      const response = await fetch('https://aquatrack-backend.fly.dev/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      // --- Handle response ---
      if (response.ok) {
        const data = await response.json();
        console.log('Login successful:', data);

        // If your backend sends a token
        if (data.access_token) {
          // Save token to AsyncStorage (React Native persistent storage)
          await AsyncStorage.setItem('access_token', data.access_token);
          console.log('Token saved in storage');
        }

        // --- FIXED: Navigate to the CustomerDashboard with the correct PascalCase name ---
        navigation.navigate('CustomerDashboard');
      } else {
        // Handle server error response
        const errorText = await response.text();
        if (response.status === 404) {
          showErrorModal('Login failed: The server could not find the specified login endpoint. Please check the URL.');
        } else {
          try {
            const errorData = JSON.parse(errorText);
            showErrorModal(`Login failed: ${getErrorMessage(errorData)}`);
          } catch (jsonError) {
            console.error('Error parsing server error:', errorText);
            showErrorModal(`Login failed. Server returned status: ${response.status}`);
          }
        }
      }
    } catch (error) {
      // Handle network or fetch errors
      console.error('Login API call failed:', error);
      showErrorModal('Unable to connect to the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setCurrentScreen('resetPasswordInitiate');
  };

  const handleInitiateReset = (email: string) => {
    console.log('Initiating password reset for:', email);
    setOtpFlowType('forgotPassword');
    setDataForOtp({ email, role: 'customer' }); // Store email for OTP verification
    setCurrentScreen('otp');
  };

  const handleOtpVerifiedForForgotPassword = () => {
    setCurrentScreen('resetNewPassword');
  };

  const handlePasswordReset = () => {
    showSuccessModal('Password has been successfully reset. Please log in.');
    setCurrentScreen('login');
  };

  const handleSignupSubmit = async () => {
    if (!signupFullName || !signupEmail || !signupPassword || !signupConfirmPassword) {
      showErrorModal('Signup failed: All fields are mandatory.');
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      showErrorModal('Signup failed: Passwords do not match.');
      return;
    }
    if (!validatePassword(signupPassword)) {
      showErrorModal(
        'Signup failed: Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.'
      );
      return;
    }
    if (!validateEmail(signupEmail)) {
      showErrorModal('Signup failed: Invalid email format.');
      return;
    }
    // The backend doesn't seem to require mobile number for this flow.
    // If you need it, uncomment the validation and add it to the payload.
    // if (!validateMobile(signupMobileNumber)) {
    //   showErrorModal('Signup failed: Invalid mobile number format. Must be 10 digits.');
    //   return;
    // }

    setIsLoading(true);
    try {
      const otpRequestPayload = {
        email: signupEmail,
        is_for_signup: true,
      };

      const response = await fetch('https://aquatrack-backend.fly.dev/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(otpRequestPayload),
      });

      if (response.ok) {
        setOtpFlowType('signup');
        setDataForOtp({
          full_name: signupFullName,
          email: signupEmail,
          password: signupPassword,
          confirm_password: signupConfirmPassword,
          role: 'customer',
        });
        setCurrentScreen('otp');
      } else {
        const errorText = await response.text();
        try {
          const errorData = JSON.parse(errorText);
          showErrorModal(`Failed to send OTP: ${getErrorMessage(errorData)}`);
        } catch (jsonError) {
          console.error('Failed to parse JSON error response:', errorText);
          showErrorModal(`Failed to send OTP. The server returned an error. Status code: ${response.status}`);
        }
      }
    } catch (error) {
      console.error('API call failed:', error);
      showErrorModal('An error occurred while trying to connect to the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpVerifiedForSignup = async () => {
    if (!dataForOtp) {
      showErrorModal('Signup data is missing. Please try again.');
      return;
    }

    const payload = {
      full_name: dataForOtp.full_name,
      email: dataForOtp.email,
      password: dataForOtp.password,
      confirm_password: dataForOtp.confirm_password,
      role: 'customer',
      // --- FIX: Removed the `status` field entirely as it was causing the backend error ---
      // status: 'active',
    };

    setIsLoading(true);
    try {
      const response = await fetch('https://aquatrack-backend.fly.dev/users/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const responseText = await response.text();
        if (responseText) {
          const result = JSON.parse(responseText);
          console.log('Customer signup successful:', result);
        }
        showSuccessModal('Signup was successful! You can now log in.');
        setCurrentScreen('login');
      } else {
        const errorText = await response.text();
        try {
          const errorData = JSON.parse(errorText);
          showErrorModal(`Signup failed: ${getErrorMessage(errorData)}`);
        } catch (jsonError) {
          console.error('Failed to parse JSON error response:', errorText);
          showErrorModal(`Signup failed: The server returned an error. Status code: ${response.status}`);
        }
      }
    } catch (error) {
      console.error('API call failed:', error);
      showErrorModal('An error occurred while trying to connect to the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderContent = () => {
    if (currentScreen === 'resetPasswordInitiate') {
      return <ResetPasswordInitiateScreen onBackToLogin={() => setCurrentScreen('login')} onInitiateReset={handleInitiateReset} />;
    }
    if (currentScreen === 'otp' && otpFlowType === 'forgotPassword' && dataForOtp) {
      return <OtpVerificationScreen onOtpVerified={handleOtpVerifiedForForgotPassword} onBack={() => setCurrentScreen('resetPasswordInitiate')} otpFlowType='forgotPassword' email={dataForOtp?.email} />;
    }
    if (currentScreen === 'otp' && otpFlowType === 'signup' && dataForOtp) {
      return <OtpVerificationScreen onOtpVerified={handleOtpVerifiedForSignup} onBack={() => setCurrentScreen('signup')} otpFlowType='signup' email={dataForOtp?.email} />;
    }
    if (currentScreen === 'resetNewPassword' && dataForOtp?.email) {
      return <ResetNewPasswordScreen onPasswordReset={handlePasswordReset} onBack={() => setCurrentScreen('resetPasswordInitiate')} email={dataForOtp.email} />;
    }

    return (
      <View style={styles.contentContainer}>
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, currentScreen === 'login' && styles.activeTabButton]}
            onPress={() => setCurrentScreen('login')}
          >
            <Text style={[styles.tabText, currentScreen === 'login' && styles.activeTabText]}>Log in</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, currentScreen === 'signup' && styles.activeTabButton]}
            onPress={() => setCurrentScreen('signup')}
          >
            <Text style={[styles.tabText, currentScreen === 'signup' && styles.activeTabText]}>Sign up</Text>
          </TouchableOpacity>
        </View>

        {currentScreen === 'login' && (
          <View style={styles.formContainer}>
            <Text style={styles.label}>Your Email</Text>
            <TextInput
              style={styles.input}
              keyboardType="email-address"
              placeholder="contact@dscode.com"
              placeholderTextColor="#999"
              value={loginEmail}
              onChangeText={setLoginEmail}
            />
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.passwordInput}
                secureTextEntry={!showLoginPassword}
                placeholder="Password"
                placeholderTextColor="#999"
                value={loginPassword}
                onChangeText={setLoginPassword}
              />
              <EyeIcon isVisible={showLoginPassword} onPress={() => setShowLoginPassword(!showLoginPassword)} />
            </View>
            <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPasswordButton}>
              <Text style={styles.forgotPasswordText}>Forgot password?</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryButton} onPress={handleLogin} disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>Continue</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {currentScreen === 'signup' && (
          <ScrollView style={styles.formContainer}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Shagun Bhatia"
              placeholderTextColor="#999"
              value={signupFullName}
              onChangeText={setSignupFullName}
            />
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              keyboardType="email-address"
              placeholder="contact@dscode.com"
              placeholderTextColor="#999"
              value={signupEmail}
              onChangeText={setSignupEmail}
            />
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.passwordInput}
                secureTextEntry={!showSignupPassword}
                placeholder="Password"
                placeholderTextColor="#999"
                value={signupPassword}
                onChangeText={setSignupPassword}
              />
              <EyeIcon isVisible={showSignupPassword} onPress={() => setShowSignupPassword(!showSignupPassword)} />
            </View>
            <Text style={styles.label}>Confirm Password</Text>
            <View style={styles.passwordInputContainer}>
              <TextInput
                style={styles.passwordInput}
                secureTextEntry={!showConfirmPassword}
                placeholder="Confirm Password"
                placeholderTextColor="#999"
                value={signupConfirmPassword}
                onChangeText={setSignupConfirmPassword}
              />
              <EyeIcon isVisible={showConfirmPassword} onPress={() => setShowConfirmPassword(!showConfirmPassword)} />
            </View>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleSignupSubmit}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>Sign Up</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {renderContent()}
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
            <TouchableOpacity style={styles.errorModalButton} onPress={() => setIsErrorModalVisible(false)}>
              <Text style={styles.errorModalButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={isSuccessModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsSuccessModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.errorModalContent}>
            <Text style={styles.successModalTitle}>Success!</Text>
            <Text style={styles.errorModalMessage}>{successMessage}</Text>
            <TouchableOpacity style={styles.errorModalButton} onPress={() => setIsSuccessModalVisible(false)}>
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
    backgroundColor: '#f5f5f5',
  },
  contentContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'flex-start',
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 5,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabButton: {
    borderBottomColor: '#6200EE',
  },
  tabText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#888',
  },
  activeTabText: {
    color: '#6200EE',
  },
  formContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 5,
  },
  label: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
    marginTop: 15,
    fontWeight: '600',
  },
  input: {
    height: 50,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    paddingHorizontal: 15,
    fontSize: 16,
    borderColor: '#e0e0e0',
    borderWidth: 1,
  },
  passwordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    borderColor: '#e0e0e0',
    borderWidth: 1,
    height: 50,
    paddingHorizontal: 15,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
  },
  eyeIcon: {
    padding: 10,
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: 10,
  },
  forgotPasswordText: {
    color: '#6200EE',
    fontSize: 14,
  },
  primaryButton: {
    backgroundColor: '#6200EE',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
    minHeight: 50,
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryTextButton: {
    marginTop: 15,
    alignItems: 'center',
  },
  secondaryTextButtonText: {
    color: '#6200EE',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorModalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    width: '80%',
    alignItems: 'center',
  },
  errorModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF3B30',
    marginBottom: 10,
  },
  successModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CD964',
    marginBottom: 10,
  },
  errorModalMessage: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  errorModalButton: {
    backgroundColor: '#6200EE',
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  errorModalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
});

export default CustomerAuthScreen;