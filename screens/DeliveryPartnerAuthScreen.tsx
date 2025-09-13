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
import AsyncStorage from '@react-native-async-storage/async-storage';

// List of Indian states for the dropdown
const indianStates = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim',
  'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal'
];

// List of Govt ID types for the dropdown
const govtIdTypes = ['Aadhar', 'PAN', 'Voter ID'];

// Define a type for the mock API response to resolve TypeScript errors.
interface MockResponse {
  status: number;
  ok?: boolean;
  json?: () => Promise<any>;
  text?: () => Promise<string>;
}

// --- Helper function to get a readable error message from API response ---
const getErrorMessage = (errorData: any): string => {
  if (errorData && typeof errorData.detail === 'string') {
    return errorData.detail;
  }
  return JSON.stringify(errorData, null, 2) || 'An unknown error occurred.';
};

// --- NEW COMPONENT: OTP Verification Screen ---
const OtpVerificationScreen = ({ onOtpVerified, onBack, otpFlowType, mobileNumber, email }: {
  onOtpVerified: () => void;
  onBack: () => void;
  otpFlowType: 'signup' | 'forgotPassword';
  mobileNumber?: string;
  email?: string;
}) => {
  const [otp, setOtp] = useState<string>('');
  const [isErrorModalVisible, setIsErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const showErrorModal = (message: string) => {
    setErrorMessage(message);
    setIsErrorModalVisible(true);
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) { // Assuming a 6-digit OTP
      showErrorModal('Please enter a valid 6-digit OTP.');
      return;
    }

    setIsLoading(true);
    // Simulate a real API call for OTP verification
    console.log('Verifying OTP:', otp, 'for flow:', otpFlowType);
    try {
      // DYNAMIC API ENDPOINT: Choose the correct API based on the flow type
      let apiUrl;
      // CORRECTED: The backend expects 'otp_code', not 'otp'
      const payload: any = { otp_code: otp };

      if (otpFlowType === 'signup') {
        apiUrl = 'https://aquatrack-backend.fly.dev/auth/verify-signup-otp';
        payload.email = email;
        payload.mobile_number = mobileNumber;
      } else if (otpFlowType === 'forgotPassword') {
        apiUrl = 'https://aquatrack-backend.fly.dev/auth/verify-forgot-password-otp';
        payload.email = email;
      } else {
        showErrorModal('Invalid OTP verification flow type.');
        setIsLoading(false);
        return;
      }

      const response: Response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        // If the OTP is correct, the backend would return a success status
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

  const getTitle = () => {
    return otpFlowType === 'signup' ? 'Verify Mobile Number' : 'Verify Account';
  };

  const getInstructionText = () => {
    const mobilePart = mobileNumber ? `your mobile number ending in ${mobileNumber.slice(-4)}` : 'your registered mobile number';
    const emailPart = email ? `and to your email ${email}` : '';
    const text = otpFlowType === 'signup'
      ? `A 6-digit OTP has been sent to ${mobilePart} ${emailPart}.`
      : 'A 6-digit OTP has been sent to your registered email or phone number.';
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

// --- NEW COMPONENT: Reset New Password Screen ---
const ResetNewPasswordScreen = ({ onPasswordReset, onBack, email }: { onPasswordReset: () => void; onBack: () => void; email: string }) => {
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [isErrorModalVisible, setIsErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validatePassword = (password: string) => {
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
    // Simulate a real API call to update the password
    try {
      const response: Response = await fetch('https://aquatrack-backend.fly.dev/auth/reset-password', {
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

  // Correct reusable EyeIcon component
  const EyeIcon = ({ isVisible, onPress }: { isVisible: boolean; onPress: () => void }) => (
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


// The original ForgotPasswordScreen is renamed to better reflect its purpose.
const ResetPasswordInitiateScreen = ({ onBackToLogin, onInitiateReset }: { onBackToLogin: () => void; onInitiateReset: (email: string) => void }) => {
  const [email, setEmail] = useState<string>('');
  const [isErrorModalVisible, setIsErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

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
    // This is the new, correct API call to request an OTP.
    try {
      // NOTE: For Android emulators, 10.0.2.2 is the alias for the host machine's localhost.
      const response: Response = await fetch('https://aquatrack-backend.fly.dev/auth/request-otp', {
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
        // After sending the request successfully, we navigate to the OTP screen.
        console.log('Sending password reset link/OTP to:', email);
        onInitiateReset(email);
      } else {
        const errorText = await response.text();
        try {
          const errorData = JSON.parse(errorText);
          // Use the new helper function to get a clean error message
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


const DeliveryPartnerAuthScreen = ({ onSuccess }: { onSuccess: (token: string) => void }) => {
  // Now managing the current screen state
  const [currentScreen, setCurrentScreen] = useState<'login' | 'signup' | 'resetPasswordInitiate' | 'otp' | 'resetNewPassword'>('login');
  const [otpFlowType, setOtpFlowType] = useState<'signup' | 'forgotPassword' | null>(null);
  const [dataForOtp, setDataForOtp] = useState<any>(null); // To store data for the OTP screen

  // State for login form fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Use state to manage the two-page signup form
  const [signupPage, setSignupPage] = useState(1);
  // State for signup form fields - Page 1
  const [signupFullName, setSignupFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [signupMobileNumber, setSignupMobileNumber] = useState('');

  // State for signup form fields - Page 2
  const [idType, setIdType] = useState(''); // Renamed to match backend
  const [govtIdNumber, setGovtIdNumber] = useState(''); // New state for ID number
  const [currentAddress, setCurrentAddress] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [drivingLicenseNumber, setDrivingLicenseNumber] = useState('');

  // States for file uploads and dropdown visibility.
  const [govtIdPhoto, setGovtIdPhoto] = useState<string | null>(null); // Renamed to match backend
  const [deliveryPhoto, setDeliveryPhoto] = useState<string | null>(null); // Renamed to match backend
  const [isStateDropdownVisible, setIsStateDropdownVisible] = useState(false);
  const [isGovtIdDropdownVisible, setIsGovtIdDropdownVisible] = useState(false);


  // States for password visibility
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);


  // States for the validation pop-up modal
  const [isErrorModalVisible, setIsErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // New state for signup success modal
  const [isSuccessModalVisible, setIsSuccessModalVisible] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Custom EyeIcon component for password visibility
  const EyeIcon = ({ isVisible, onPress }: { isVisible: boolean; onPress: () => void }) => (
    <TouchableOpacity onPress={onPress} style={styles.eyeIcon}>
      <Text style={{ color: '#A9A9A9' }}>{isVisible ? '🙈' : '👁️'}</Text>
    </TouchableOpacity>
  );


  // Simple validation functions, with types added for parameters
  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  };

  const validateMobile = (mobile: string) => {
    const re = /^[6-9]\d{9}$/;
    return re.test(mobile);
  };

  const validatePassword = (password: string) => {
    // Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character
    const re = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return re.test(password);
  }

  const showErrorModal = (message: string) => {
    setErrorMessage(message);
    setIsErrorModalVisible(true);
  };

  // New function to show the success modal
  const showSuccessModal = (message: string) => {
    setSuccessMessage(message);
    setIsSuccessModalVisible(true);
  };

  // Handle the login button press
  const handleLogin = async () => {
    if (!loginEmail || !loginPassword) {
      showErrorModal('Login failed: All fields are mandatory.');
      return;
    }
    if (!validateEmail(loginEmail)) {
      showErrorModal('Login failed: Invalid email format.');
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        email: loginEmail,
        password: loginPassword,
        role: 'delivery',
      };
      console.log('Sending login payload:', payload);

      const response: Response = await fetch('https://aquatrack-backend.fly.dev/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        const token = data.access_token;
        const deliveryPartnerId = data.user_id;

        // KEY FIX: Store the token using a consistent key
        await AsyncStorage.setItem('deliveryPartnerToken', token);
        console.log('Login successful, token stored:', token);

        // Pass the token back to the parent component
        onSuccess(token);
      } else {
        const errorText = await response.text();
        try {
          const errorData = JSON.parse(errorText);
          showErrorModal(`Login failed: ${getErrorMessage(errorData)}`);
        } catch (jsonError) {
          console.error('Failed to parse JSON error response:', errorText);
          showErrorModal(`Login failed. The server returned an error. Status code: ${response.status}`);
        }
      }
    } catch (error) {
      console.error('Login API call failed:', error);
      showErrorModal('An error occurred while trying to connect to the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };


  // Function to navigate to the reset password initiation screen
  const handleForgotPassword = () => {
    setCurrentScreen('resetPasswordInitiate');
  };

  // Function to handle the initiation of password reset, leading to OTP screen
  const handleInitiateReset = (email: string) => {
    // Simulate sending OTP, then navigate to OTP screen
    console.log('Initiating password reset for:', email);
    setOtpFlowType('forgotPassword');
    // Store email for later use if needed
    setDataForOtp({ email });
    setCurrentScreen('otp');
  };

  // Function to handle successful OTP verification for the forgot password flow
  const handleOtpVerifiedForForgotPassword = () => {
    setCurrentScreen('resetNewPassword');
  };

  // Function to handle successful new password reset
  const handlePasswordReset = () => {
    // Show a success message and go back to login
    showSuccessModal('Password has been successfully reset. Please log in.');
    setCurrentScreen('login');
  };

  // Handle the signup 'Next' button press for page 1
  const handleSignupNext = () => {
    if (!signupFullName || !signupEmail || !signupPassword || !signupConfirmPassword || !signupMobileNumber) {
      showErrorModal('Signup failed: All fields on this page are mandatory.');
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      showErrorModal('Signup failed: Passwords do not match.');
      return;
    }
    if (!validatePassword(signupPassword)) {
      showErrorModal('Signup failed: Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.');
      return;
    }
    if (!validateEmail(signupEmail)) {
      showErrorModal('Signup failed: Invalid email format.');
      return;
    }
    if (!validateMobile(signupMobileNumber)) {
      showErrorModal('Signup failed: Invalid mobile number format. Must be 10 digits.');
      return;
    }
    // All validation passed, proceed to the next page
    setSignupPage(2);
  };

  // Handle the signup 'Submit' button press for page 2
  const handleSignupSubmit = async () => {
    if (!idType || !govtIdNumber || !currentAddress || !state || !city || !vehicleNumber || !drivingLicenseNumber) {
      showErrorModal('Signup failed: All fields on this page are mandatory.');
      return;
    }
    if (!govtIdPhoto || !deliveryPhoto) {
      showErrorModal('Signup failed: Both Govt ID and Driving License must be uploaded.');
      return;
    }

    setIsLoading(true);
    // NEW LOGIC: First, request an OTP from the backend.
    try {
      const otpRequestPayload = {
        mobile_number: signupMobileNumber,
        email: signupEmail,
        is_for_signup: true,
      };

      const response: Response = await fetch('https://aquatrack-backend.fly.dev/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(otpRequestPayload),
      });

      if (response.ok) {
        // If the OTP request is successful, proceed to the OTP screen
        setOtpFlowType('signup');
        setDataForOtp({
          full_name: signupFullName,
          email: signupEmail,
          mobile_number: signupMobileNumber,
          password: signupPassword,
          confirm_password: signupConfirmPassword,
          id_type: idType,
          govt_id_number: govtIdNumber,
          current_address: currentAddress,
          state: state,
          city: city,
          vehicle_number: vehicleNumber,
          driving_license_number: drivingLicenseNumber,
          govt_id_photo: govtIdPhoto,
          delivery_photo: deliveryPhoto,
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

  // This function will be called by the OTP screen after successful verification
  const handleOtpVerifiedForSignup = async () => {
    const payload = {
      full_name: dataForOtp.full_name,
      email: dataForOtp.email,
      mobile_number: dataForOtp.mobile_number,
      password: dataForOtp.password,
      confirm_password: dataForOtp.confirm_password,
      role: 'delivery', // Hardcoded as per the original code
      status: 'pending', // Hardcoded as per the original code
      region_id: 0, // Hardcoded as per the original code
      govt_id: dataForOtp.govt_id_number,
      id_type: dataForOtp.id_type,
      current_address: dataForOtp.current_address,
      state: dataForOtp.state,
      city: dataForOtp.city,
      vehicle_number: dataForOtp.vehicle_number,
      driving_license_number: dataForOtp.driving_license_number,
      govt_id_photo: dataForOtp.govt_id_photo,
      delivery_photo: dataForOtp.delivery_photo,
    };

    setIsLoading(true);
    try {
      const response: Response = await fetch('https://aquatrack-backend.fly.dev/users/signup', {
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
          console.log('Delivery Partner signup successful:', result);
        }
        showSuccessModal('Signup was successful! Please log in to continue.');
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

  // Placeholder functions for file uploads
  const handleUploadGovtId = () => {
    console.log('Simulating Govt ID upload...');
    setGovtIdPhoto('https://example.com/images/govt_id_photo.jpg');
    // In a real app, you would use a library like react-native-document-picker or react-native-image-picker
  };

  const handleUploadDeliveryPhoto = () => {
    console.log('Simulating Delivery Photo upload...');
    setDeliveryPhoto('https://example.com/images/delivery_photo.jpg');
    // In a real app, you would use a library like react-native-document-picker or react-native-image-picker
  };


  const renderContent = () => {
    if (currentScreen === 'resetPasswordInitiate') {
      return <ResetPasswordInitiateScreen onBackToLogin={() => setCurrentScreen('login')} onInitiateReset={handleInitiateReset} />;
    }
    if (currentScreen === 'otp' && otpFlowType === 'forgotPassword') {
      return <OtpVerificationScreen onOtpVerified={handleOtpVerifiedForForgotPassword} onBack={() => setCurrentScreen('resetPasswordInitiate')} otpFlowType='forgotPassword' mobileNumber={dataForOtp?.mobileNumber} email={dataForOtp?.email} />;
    }
    if (currentScreen === 'otp' && otpFlowType === 'signup') {
      return <OtpVerificationScreen onOtpVerified={handleOtpVerifiedForSignup} onBack={() => setSignupPage(2)} otpFlowType='signup' mobileNumber={dataForOtp?.mobile_number} email={dataForOtp?.email} />;
    }
    if (currentScreen === 'resetNewPassword') {
      return <ResetNewPasswordScreen onPasswordReset={handlePasswordReset} onBack={() => setCurrentScreen('resetPasswordInitiate')} email={dataForOtp?.email} />;
    }

    return (
      <View style={styles.contentContainer}>
        {/* Tab Switcher */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, currentScreen === 'login' && styles.activeTabButton]}
            onPress={() => setCurrentScreen('login')}
          >
            <Text style={[styles.tabText, currentScreen === 'login' && styles.activeTabText]}>Log in</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, currentScreen === 'signup' && styles.activeTabButton]}
            onPress={() => { setCurrentScreen('signup'); setSignupPage(1); }}
          >
            <Text style={[styles.tabText, currentScreen === 'signup' && styles.activeTabText]}>Sign up</Text>
          </TouchableOpacity>
        </View>

        {/* Login Form */}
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

        {/* Signup Form - Page 1 */}
        {currentScreen === 'signup' && signupPage === 1 && (
          <ScrollView style={styles.formContainer}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Shagun Bhatia"
              placeholderTextColor="#999"
              value={signupFullName}
              onChangeText={setSignupFullName}
            />
            <Text style={styles.label}>Your Email</Text>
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
            <Text style={styles.label}>Mobile Number</Text>
            <TextInput
              style={styles.input}
              keyboardType="phone-pad"
              placeholder="9876543210"
              placeholderTextColor="#999"
              maxLength={10}
              value={signupMobileNumber}
              onChangeText={setSignupMobileNumber}
            />
            <TouchableOpacity style={styles.primaryButton} onPress={handleSignupNext}>
              <Text style={styles.primaryButtonText}>Next</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* Signup Form - Page 2 */}
        {currentScreen === 'signup' && signupPage === 2 && (
          <ScrollView style={styles.formContainer}>
            <Text style={styles.label}>Govt ID Type</Text>
            <TouchableOpacity style={styles.dropdownButton} onPress={() => setIsGovtIdDropdownVisible(!isGovtIdDropdownVisible)}>
              <Text style={styles.dropdownButtonText}>{idType || 'Select ID Type'}</Text>
            </TouchableOpacity>
            {isGovtIdDropdownVisible && (
              <View style={styles.dropdownList}>
                {govtIdTypes.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setIdType(item);
                      setIsGovtIdDropdownVisible(false);
                    }}>
                    <Text>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <Text style={styles.label}>Govt ID Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter Govt ID Number"
              placeholderTextColor="#999"
              value={govtIdNumber}
              onChangeText={setGovtIdNumber}
            />
            <Text style={styles.label}>Current Address</Text>
            <TextInput
              style={styles.input}
              placeholder="Address"
              placeholderTextColor="#999"
              value={currentAddress}
              onChangeText={setCurrentAddress}
            />
            <Text style={styles.label}>State</Text>
            <TouchableOpacity style={styles.dropdownButton} onPress={() => setIsStateDropdownVisible(!isStateDropdownVisible)}>
              <Text style={styles.dropdownButtonText}>{state || 'Select State'}</Text>
            </TouchableOpacity>
            {isStateDropdownVisible && (
              <View style={styles.dropdownList}>
                {indianStates.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setState(item);
                      setIsStateDropdownVisible(false);
                    }}>
                    <Text>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <Text style={styles.label}>City</Text>
            <TextInput
              style={styles.input}
              placeholder="City"
              placeholderTextColor="#999"
              value={city}
              onChangeText={setCity}
            />
            <Text style={styles.label}>Vehicle Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Vehicle Number (e.g., DL-01-AB-1234)"
              placeholderTextColor="#999"
              value={vehicleNumber}
              onChangeText={setVehicleNumber}
            />
            <Text style={styles.label}>Driving License Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Driving License Number"
              placeholderTextColor="#999"
              value={drivingLicenseNumber}
              onChangeText={setDrivingLicenseNumber}
            />
            <Text style={styles.label}>Upload Govt ID Photo</Text>
            <TouchableOpacity style={styles.uploadButton} onPress={handleUploadGovtId}>
              <Text style={styles.uploadButtonText}>{govtIdPhoto ? 'File Uploaded ✅' : 'Choose File'}</Text>
            </TouchableOpacity>
            <Text style={styles.label}>Upload Delivery Photo</Text>
            <TouchableOpacity style={styles.uploadButton} onPress={handleUploadDeliveryPhoto}>
              <Text style={styles.uploadButtonText}>{deliveryPhoto ? 'File Uploaded ✅' : 'Choose File'}</Text>
            </TouchableOpacity>
            <View style={styles.buttonGroup}>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => setSignupPage(1)}>
                <Text style={styles.secondaryButtonText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryButton} onPress={handleSignupSubmit} disabled={isLoading}>
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>Sign Up</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerText}>Delivery Partner</Text>
        </View>
        {renderContent()}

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
              <TouchableOpacity style={styles.errorModalButton} onPress={() => setIsErrorModalVisible(false)}>
                <Text style={styles.errorModalButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Success Modal */}
        <Modal
          visible={isSuccessModalVisible}
          animationType="fade"
          transparent={true}
          onRequestClose={() => {
            setIsSuccessModalVisible(false);
            setCurrentScreen('login');
          }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.successModalContent}>
              <Text style={styles.successModalTitle}>Success!</Text>
              <Text style={styles.successModalMessage}>{successMessage}</Text>
              <TouchableOpacity
                style={styles.successModalButton}
                onPress={() => {
                  setIsSuccessModalVisible(false);
                  setCurrentScreen('login');
                }}
              >
                <Text style={styles.successModalButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
};


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  header: {
    width: '100%',
    padding: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  headerText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007BFF',
  },
  contentContainer: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    padding: 20,
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: '#E0E0E0',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTabButton: {
    backgroundColor: '#007BFF',
  },
  tabText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  formContainer: {
    width: '100%',
  },
  label: {
    fontSize: 14,
    color: '#333333',
    marginBottom: 5,
    fontWeight: '500',
    marginTop: 15,
  },
  input: {
    width: '100%',
    height: 45,
    borderColor: '#E0E0E0',
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    backgroundColor: '#FFFFFF',
    fontSize: 16,
    color: '#000000',
  },
  passwordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    height: 45,
    borderColor: '#E0E0E0',
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    backgroundColor: '#FFFFFF',
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    color: '#000000',
  },
  eyeIcon: {
    padding: 5,
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: 10,
  },
  forgotPasswordText: {
    color: '#007BFF',
    fontSize: 14,
    fontWeight: '500',
  },
  primaryButton: {
    backgroundColor: '#007BFF',
    paddingVertical: 15,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 20,
    width: '100%',
    height: 50,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: '#E0E0E0',
    paddingVertical: 15,
    borderRadius: 5,
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  secondaryButtonText: {
    color: '#333333',
    fontSize: 16,
    fontWeight: 'bold',
  },
  dropdownButton: {
    height: 45,
    borderColor: '#E0E0E0',
    borderWidth: 1,
    borderRadius: 5,
    justifyContent: 'center',
    paddingHorizontal: 10,
    backgroundColor: '#FFFFFF',
  },
  dropdownButtonText: {
    fontSize: 16,
    color: '#000000',
  },
  dropdownList: {
    borderColor: '#E0E0E0',
    borderWidth: 1,
    borderRadius: 5,
    marginTop: 5,
  },
  dropdownItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  uploadButton: {
    height: 45,
    borderColor: '#E0E0E0',
    borderWidth: 1,
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E9F5FF',
    marginTop: 5,
  },
  uploadButtonText: {
    color: '#007BFF',
    fontSize: 16,
    fontWeight: '500',
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  errorModalContent: {
    width: 300,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    alignItems: 'center',
  },
  errorModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF3B30',
    marginBottom: 10,
  },
  errorModalMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  errorModalButton: {
    width: '100%',
    paddingVertical: 10,
    backgroundColor: '#FF3B30',
    borderRadius: 5,
    alignItems: 'center',
  },
  errorModalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  successModalContent: {
    width: 300,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    alignItems: 'center',
  },
  successModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#34C759',
    marginBottom: 10,
  },
  successModalMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  successModalButton: {
    width: '100%',
    paddingVertical: 10,
    backgroundColor: '#34C759',
    borderRadius: 5,
    alignItems: 'center',
  },
  successModalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  secondaryTextButton: {
    marginTop: 15,
    alignItems: 'center',
  },
  secondaryTextButtonText: {
    color: '#007BFF',
    fontSize: 14,
  },
});

export default DeliveryPartnerAuthScreen;