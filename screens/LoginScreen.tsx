import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ImageBackground, // Import ImageBackground component
} from 'react-native';

const { width } = Dimensions.get('window');

// The image path has been updated to point to the new location in your project.
// The path './assets/backgroundimage.png' is relative to the current file.
const waterBackground = require('./assets/backgroundimage.png');

// You can create a logo image here if you have one separately
// const logo = require('../assets/your-logo.png');

/**
 * The main login screen component.
 * This screen serves as a router, directing users to the appropriate
 * authentication screen based on their role (Customer, Delivery Partner, Partner, or Super Admin).
 * Token handling (verification, storage) is handled on the respective authentication screens,
 * not here. This screen's primary job is navigation.
 */
const LoginScreen = ({ navigation }: any) => {
  /**
   * Handles the customer login press.
   * Navigates the user to the CustomerAuth screen and passes the 'customer' role.
   * The actual authentication and token handling logic will reside in CustomerAuth.
   */
  const handleCustomerPress = () => {
    navigation.navigate('CustomerAuth', { role: 'customer' });
  };

  /**
   * Handles the delivery partner login press.
   * Navigates the user to the DeliveryPartnerAuth screen with the 'delivery' role.
   * The authentication and token handling for a delivery partner happens on that screen.
   */
  const handleDeliveryPartnerPress = () => {
    navigation.navigate('DeliveryPartnerAuth', { role: 'delivery' });
  };

  /**
   * Handles the partner login press.
   * This is where a partner (e.g., a franchise or business owner) would log in.
   * It navigates to a designated Partner authentication screen.
   * The authentication and token handling will be implemented within that screen.
   */
  const handlePartnerPress = () => {
    // Corrected the screen name from 'PartnerAuth' to 'PartnerScreen'
    navigation.navigate('PartnerScreen', { role: 'partner' });
  };

  /**
   * Handles the super admin login link.
   * This function directs a super administrator to their login screen.
   * The logic for verifying a super admin token and granting access to the dashboard
   * should be handled on the SuperAdminScreen itself.
   */
  const handleSuperAdminLogin = () => {
    // Navigating to the SuperAdminScreen.
    // The SuperAdminScreen should contain the logic to verify a unique Super Admin token.
    navigation.navigate('SuperAdminScreen', { role: 'superadmin' });
  };

  return (
    <ImageBackground source={waterBackground} style={styles.container}>
      {/* The logo and text are now part of the background image, so we remove the Text components */}
      <View style={styles.overlay}>
        <Text style={styles.question}>Are you?</Text>

        <View style={styles.buttonRow}>
          {/* Added the onPress handler to the Customer button */}
          <TouchableOpacity style={styles.roleButton} onPress={handleCustomerPress}>
            <Text style={styles.roleText}>Customer</Text>
          </TouchableOpacity>
          {/* The onPress handler now navigates to the correct screen name and the text is changed to 'Store/POC' */}
          <TouchableOpacity style={styles.roleButton} onPress={handlePartnerPress}>
            <Text style={styles.roleText}>Store/POC</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.orText}>OR</Text>

        {/* Added the onPress handler to the Delivery Partner button */}
        <TouchableOpacity style={styles.deliveryButton} onPress={handleDeliveryPartnerPress}>
          <Text style={styles.deliveryText}>Delivery Partner</Text>
        </TouchableOpacity>

        <Text style={styles.adminText}>Access your Super Admin dashboard</Text>
        {/* The onPress handler now navigates to the correct screen name */}
        <TouchableOpacity onPress={handleSuperAdminLogin}>
          <Text style={styles.loginLink}>Log in</Text>
        </TouchableOpacity>
      </View>
    </ImageBackground>
  );
};

const aqua = '#00BFFF';
const lightBg = '#E6F7FF'; // This is now overridden by the ImageBackground

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)', // Optional, but can help with text readability
  },
  // The placeholder and title/subtitle styles are no longer needed, but kept for reference
  placeholderText: {
    fontSize: 16,
    color: '#999',
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  subtitle: {
    fontSize: 14,
    color: '#555',
    marginBottom: 30,
    fontStyle: 'italic',
  },
  question: {
    fontSize: 20,
    marginBottom: 20,
    color: '#333', // Changed to dark gray for better visibility
    fontWeight: 'bold' // Added bold
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: width * 0.8,
    marginBottom: 20,
  },
  roleButton: {
    flex: 1,
    backgroundColor: aqua,
    padding: 15,
    marginHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
  },
  roleText: {
    color: 'white',
    fontWeight: 'bold',
  },
  orText: {
    marginVertical: 10,
    fontSize: 16,
    color: '#333', // Changed to dark gray for better visibility
    fontWeight: 'bold' // Added bold
  },
  deliveryButton: {
    width: width * 0.8,
    backgroundColor: 'white',
    padding: 15,
    borderWidth: 1,
    borderColor: aqua,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 25,
  },
  deliveryText: {
    color: aqua,
    fontWeight: 'bold',
  },
  adminText: {
    fontSize: 14,
    color: '#333', // Changed to dark gray for better visibility
    fontWeight: 'bold' // Added bold
  },
  loginLink: {
    fontSize: 16,
    color: '#0056b3', // Changed to a darker blue
    fontWeight: 'bold', // Changed from 600 to bold for more impact
    textDecorationLine: 'underline',
  },
});

export default LoginScreen;
