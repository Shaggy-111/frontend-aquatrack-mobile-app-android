import React, { useState, useEffect } from 'react';
import {
    SafeAreaView,
    ScrollView,
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    TextInput,
    Alert,
    ActivityIndicator,
    Modal,
    FlatList,
    Linking,
    Animated,
    Easing,
} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { exportToExcel } from './utils/excelExport';

// --- Interfaces ---
interface PartnerComplaint {
    id: string;
    subject: string;
    description: string;
    date: Date;
    status: 'New' | 'In Progress' | 'Resolved';
    raisedBy: 'Partner' | 'Delivery Partner';
}

interface Order {
    id: string;
    bottles: number;
    status: 'Pending' | 'In Transit' | 'Delivered' | 'Cancelled' | 'Accepted';
    orderDate: Date;
    customerName: string;
    isPartnerOrder: boolean;
    partnerName?: string;
}

interface ReportOut {
    id: number;
    report_date: string;
    file_path: string;
}

interface ComplaintOut {
    id: number;
    subject: string;
    description: string;
    status: 'pending' | 'resolved';
    solution?: string | null;
    created_at: string;
    created_by: {
        full_name: string;
    };
    assigned_to: {
        full_name: string;
    };
}


const Card = ({ label, value, icon, onPress }: { label: string; value: string; icon: string; onPress?: () => void }) => (
    <TouchableOpacity onPress={onPress} style={{ width: '48%' }}>
        <View style={styles.card}>
            <Text style={styles.cardIcon}>{icon}</Text>
            <Text style={styles.cardValue}>{value}</Text>
            <Text style={styles.cardLabel}>{label}</Text>
        </View>
    </TouchableOpacity>
);

const Sidebar = ({
    currentTab,
    onSelectTab,
    onClose,
    onLogout,
}: {
    currentTab: string;
    onSelectTab: (tab: string) => void;
    onClose: () => void;
    onLogout: () => void;
}) => (
    <View style={styles.sidebarContainer}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
        <View style={styles.sidebarHeader}>
            <Text style={styles.sidebarHeaderTitle}>Partner Menu</Text>
        </View>
        <ScrollView>
            <SidebarItem label="Dashboard" icon="📊" name="dashboard" active={currentTab === 'dashboard'} onSelect={onSelectTab} />
            <SidebarItem label="My Orders" icon="📋" name="myOrders" active={currentTab === 'myOrders'} onSelect={onSelectTab} />
            <SidebarItem label="Place Order" icon="🛒" name="placeOrder" active={currentTab === 'placeOrder'} onSelect={onSelectTab} />
            <SidebarItem label="Complaints" icon="⚠️" name="complaints" active={currentTab === 'complaints'} onSelect={onSelectTab} />
            <SidebarItem label="Empty Bottles" icon="♻️" name="emptyBottles" active={currentTab === 'emptyBottles'} onSelect={onSelectTab} />
            <SidebarItem label="Test Reports" icon="🔬" name="testReports" active={currentTab === 'testReports'} onSelect={onSelectTab} />
        </ScrollView>
        <TouchableOpacity style={styles.logoutButtonSidebar} onPress={onLogout}>
            <Text style={styles.logoutButtonTextSidebar}>Log Out</Text>
        </TouchableOpacity>
    </View>
);

const SidebarItem = ({
    label,
    icon,
    name,
    active,
    onSelect,
}: {
    label: string;
    icon: string;
    name: string;
    active: boolean;
    onSelect: (name: string) => void;
}) => (
    <TouchableOpacity
        style={[styles.sidebarItem, active && styles.sidebarItemActive]}
        onPress={() => onSelect(name)}>
        <Text style={styles.sidebarIcon}>{icon}</Text>
        <Text style={[styles.sidebarText, active && styles.sidebarTextActive]}>{label}</Text>
    </TouchableOpacity>
);

const PartnerDashboard = ({ navigation }: any) => {
    const [currentTab, setCurrentTab] = useState('dashboard');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [bottlesToOrder, setBottlesToOrder] = useState('');
    const [orderAmount, setOrderAmount] = useState(0);
    const [partnerStoreId, setPartnerStoreId] = useState<number | null>(null);

    const [myOrders, setMyOrders] = useState<Order[]>([]);
    const [totalOrders, setTotalOrders] = useState(0);
    const [pendingOrders, setPendingOrders] = useState(0);
    const [deliveredOrders, setDeliveredOrders] = useState(0);
    const [emptyBottleCount, setEmptyBottleCount] = useState(0);
    
    const [reports, setReports] = useState<ReportOut[]>([]);
    const [reportsLoading, setReportsLoading] = useState(true);

    const [cancelledOrders, setCancelledOrders] = useState(0);
    const [newComplaints, setNewComplaints] = useState(0);
    const [pendingDeliveryComplaints, setPendingDeliveryComplaints] = useState(0);
    const [pendingYourComplaints, setPendingYourComplaints] = useState(0);

    const [isStartDatePickerVisible, setStartDatePickerVisibility] = useState(false);
    const [isEndDatePickerVisible, setEndDatePickerVisibility] = useState(false);
    const [startDate, setStartDate] = useState<Date | null>(null);
    const [endDate, setEndDate] = useState<Date | null>(null);
    const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
    
    const [newComplaintSubject, setNewComplaintSubject] = useState('');
    const [newComplaintDescription, setNewComplaintDescription] = useState('');
    const [complaintsRaised, setComplaintsRaised] = useState<ComplaintOut[]>([]);
    const [complaintsAssigned, setComplaintsAssigned] = useState<ComplaintOut[]>([]);

    const [todayOrders, setTodayOrders] = useState(0);
    const [deliveredToday, setDeliveredToday] = useState(0);
    const [deliveredThisMonth, setDeliveredThisMonth] = useState(0);

    const API_BASE_URL = 'https://aquatrack-backend.fly.dev';

    const fetchEmptyBottles = async (token: string) => {
        try {
            const response = await axios.get(`${API_BASE_URL}/bottle/partner/me/empty-bottles`, {
                headers: { 'Authorization': `Bearer ${token}` },
            });
            if (typeof response.data === 'number') {
                setEmptyBottleCount(response.data);
            } else {
                console.error('Invalid empty bottles response:', response.data);
                setEmptyBottleCount(0);
            }
        } catch (error) {
            console.error('Failed to fetch empty bottles:', error);
            setEmptyBottleCount(0);
        }
    };

    useEffect(() => {
        const checkTokenAndFetchData = async () => {
            setLoading(true);
            const token = await AsyncStorage.getItem('partner_token');
            if (!token) {
                Alert.alert('Session Expired', 'Please log in again.');
                navigation.navigate('LoginScreen');
                setLoading(false);
                return;
            }
            fetchData(token);
            fetchComplaints(token);
            fetchReports(token);
            fetchEmptyBottles(token);
        };

        checkTokenAndFetchData();
    }, []);

    const fetchData = async (token: string) => {
        try {
            const storesResponse = await axios.get(`${API_BASE_URL}/partners/partners/me/stores`, {
                headers: { 'Authorization': `Bearer ${token}` },
            });

            if (storesResponse.status === 401) {
                Alert.alert('Session Expired', 'Your session has expired. Please log in again.');
                handleLogout();
                return;
            }

            const storesData = storesResponse.data;
            if (storesData.length > 0) {
                setPartnerStoreId(storesData[0].id);
            } else {
                Alert.alert('Store not found', 'No store information linked to your account. You cannot place orders.');
            }

            const ordersResponse = await axios.get(`${API_BASE_URL}/partner/orders/me`, {
                headers: { 'Authorization': `Bearer ${token}` },
            });
            
            const ordersData = ordersResponse.data;
            
            const formattedOrders = (ordersData || []).map((order: any) => ({
                id: order.id.toString(),
                bottles: parseInt(order.order_details, 10),
                status: order.status === 'accepted' ? 'Pending' : order.status === 'delivered' ? 'Delivered' : 'In Transit',
                orderDate: new Date(order.created_at),
                customerName: order.store.store_name,
                isPartnerOrder: true,
                partnerName: order.partner.full_name,
            }));

            setMyOrders(formattedOrders);
            setFilteredOrders(formattedOrders);
            
            const today = new Date();
            const currentMonth = today.getMonth();
            const currentYear = today.getFullYear();

            const todayOrdersCount = formattedOrders.filter(
                (order) => order.orderDate.toDateString() === today.toDateString()
            ).length;

            const deliveredTodayCount = formattedOrders.filter(
                (order) => order.status === 'Delivered' && order.orderDate.toDateString() === today.toDateString()
            ).length;

            const deliveredThisMonthCount = formattedOrders.filter(
                (order) => order.status === 'Delivered' && order.orderDate.getMonth() === currentMonth && order.orderDate.getFullYear() === currentYear
            ).length;

            setTotalOrders(formattedOrders.length);
            setPendingOrders(formattedOrders.filter((o: any) => o.status === 'Pending' || o.status === 'In Transit').length);
            setDeliveredOrders(formattedOrders.filter((o: any) => o.status === 'Delivered').length);
            setTodayOrders(todayOrdersCount);
            setDeliveredToday(deliveredTodayCount);
            setDeliveredThisMonth(deliveredThisMonthCount);
            
        } catch (error) {
            console.error('API call failed:', error);
            Alert.alert('Data Fetch Error', 'Failed to fetch dashboard data. Please check your network and try again.');
        } finally {
            setLoading(false);
        }
    };

    const fetchComplaints = async (token: string) => {
        try {
            const myComplaintsResponse = await axios.get(
                `${API_BASE_URL}/complaints/complaints/me`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            setComplaintsRaised(myComplaintsResponse.data);

            setPendingYourComplaints(
                myComplaintsResponse.data.filter(
                    (c: ComplaintOut) => c.status === "pending"
                ).length
            );
        } catch (error: any) {
            console.error(
                "Failed to fetch raised complaints:",
                error.response?.data || error.message
            );
            setComplaintsRaised([]);
            setPendingYourComplaints(0);
        }

        try {
            const assignedComplaintsResponse = await axios.get(
                `${API_BASE_URL}/complaints/complaints/assigned`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            setComplaintsAssigned(assignedComplaintsResponse.data);

            setNewComplaints(
                assignedComplaintsResponse.data.filter(
                    (c: ComplaintOut) => c.status === "pending"
                ).length
            );
            setPendingDeliveryComplaints(
                assignedComplaintsResponse.data.filter(
                    (c: ComplaintOut) => c.status === "pending"
                ).length
            );
        } catch (error: any) {
            if (axios.isAxiosError(error) && error.response?.status === 404) {
                console.log("No complaints assigned.");
                setComplaintsAssigned([]);
                setNewComplaints(0);
                setPendingDeliveryComplaints(0);
            } else {
                console.error(
                    "Failed to fetch assigned complaints:",
                    error.response?.data || error.message
                );
                setComplaintsAssigned([]);
                setNewComplaints(0);
                setPendingDeliveryComplaints(0);
            }
        }
    };
    
    const fetchReports = async (token: string) => {
        setReportsLoading(true);
        try {
            const response = await axios.get(`${API_BASE_URL}/reports/reports/list`, {
                headers: { 'Authorization': `Bearer ${token}` },
            });
            setReports(response.data);
        } catch (error) {
            console.error('Failed to fetch reports:', error);
            Alert.alert('Error', 'Failed to load reports.');
            setReports([]);
        } finally {
            setReportsLoading(false);
        }
    };
    
    const handleLogout = async () => {
        Alert.alert(
            'Logout',
            'Are you sure you want to log out?',
            [
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
                {
                    text: 'Yes',
                    onPress: async () => {
                        await AsyncStorage.removeItem('partner_token');
                        navigation.reset({
                            index: 0,
                            routes: [{ name: 'LoginScreen' }],
                        });
                    },
                },
            ],
            { cancelable: false }
        );
    };
    
    const handleSelectTab = async (tab: string) => {
        setCurrentTab(tab);
        setIsSidebarOpen(false);
        const token = await AsyncStorage.getItem('partner_token');
        if (!token) {
            Alert.alert('Session Expired', 'Please log in again.');
            navigation.navigate('LoginScreen');
            return;
        }

        if (tab === 'complaints') {
            fetchComplaints(token);
        } else if (tab === 'testReports') {
            fetchReports(token);
        } else if (tab === 'emptyBottles') {
            fetchEmptyBottles(token);
        }
    };

    const showStartDatePicker = () => setStartDatePickerVisibility(true);
    const hideStartDatePicker = () => setStartDatePickerVisibility(false);
    const handleConfirmStartDate = (date: Date) => {
        setStartDate(date);
        hideStartDatePicker();
    };

    const showEndDatePicker = () => setEndDatePickerVisibility(true);
    const hideEndDatePicker = () => setEndDatePickerVisibility(false);
    const handleConfirmEndDate = (date: Date) => {
        setEndDate(date);
        hideEndDatePicker();
    };
    
    const handleClearDates = () => {
        setStartDate(null);
        setEndDate(null);
    };

    useEffect(() => {
        if (startDate && endDate) {
            const filtered = myOrders.filter(order => {
                const orderDate = new Date(order.orderDate);
                return orderDate >= startDate && orderDate <= endDate;
            });
            setFilteredOrders(filtered);
        } else {
            setFilteredOrders(myOrders);
        }
    }, [startDate, endDate, myOrders]);

    const handleExportOrders = async () => {
        setLoading(true);
        try {
            const token = await AsyncStorage.getItem('partner_token');
            if (!token) {
                Alert.alert('Authentication failed', 'Please log in again.');
                navigation.navigate('LoginScreen');
                return;
            }

            const response = await axios.get(`${API_BASE_URL}/partners/partners/me/orders/export-all`, {
                headers: { 'Authorization': `Bearer ${token}` },
            });

            if (response.data.length === 0) {
                Alert.alert('No Data', 'There are no orders to export.');
                return;
            }

            const ordersForExport = response.data.map((order: any) => ({
                'Order ID': order.id,
                'Bottles': order.order_details,
                'Status': order.status,
                'Date': new Date(order.created_at).toLocaleDateString(),
                'Customer Name': order.store?.store_name || 'N/A',
            }));

            const fileName = `My_Orders_${new Date().toISOString().slice(0, 10)}`;
            
            await exportToExcel(ordersForExport, fileName);

            Alert.alert('Success', `Orders exported successfully! You can find the file in your phone's file manager at: Internal Storage/Android/data/[your-package-name]/files/`);
            
        } 
        catch (error) {
            if (axios.isAxiosError(error)) {
                console.error('API Error:', error.response?.data || error.message);
                Alert.alert('Export Error', error.response?.data.detail || 'Failed to fetch orders for export. Please check your network and try again.');
            } else if (error instanceof Error) {
                console.error('General Error:', error.message);
                Alert.alert('Export Error', error.message);
            } else {
                console.error('Unknown Error:', error);
                Alert.alert('Export Error', 'An unexpected error occurred.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleRaiseComplaint = async () => {
        if (newComplaintSubject.trim() === '' || newComplaintDescription.trim() === '') {
            Alert.alert('Error', 'Please fill in all complaint details.');
            return;
        }

        const token = await AsyncStorage.getItem('partner_token');
        if (!token) {
            Alert.alert('Authentication failed', 'Please log in again.');
            navigation.navigate('LoginScreen');
            return;
        }

        const superAdminId = 1;
        const url = `${API_BASE_URL}/complaints/complaints/submit`;
        console.log(`Attempting to post to URL: ${url}`);

        try {
            const response = await axios.post(url, {
                subject: newComplaintSubject,
                description: newComplaintDescription,
                assigned_to_id: superAdminId,
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.status === 201 || response.status === 200) {
                Alert.alert('Success', 'Complaint raised successfully!');
                setNewComplaintSubject('');
                setNewComplaintDescription('');
                fetchComplaints(token);
            }

        } catch (error) {
            if (axios.isAxiosError(error)) {
                console.error('API Error:', error.response?.data || error.message);
                Alert.alert('Error', error.response?.data.detail || 'Failed to raise complaint.');
            } else if (error instanceof Error) {
                console.error('General Error:', error.message);
                Alert.alert('Error', 'An unexpected error occurred while raising the complaint.');
            }
        }
    };

    const handlePlaceOrder = async () => {
        const bottles = parseInt(bottlesToOrder, 10);
        const pricePerBottle = 42;
        const totalAmount = bottles * pricePerBottle;

        if (!partnerStoreId) {
            Alert.alert('Error', 'Store information is missing. Please try refreshing or logging in again.');
            return;
        }

        if (isNaN(bottles) || bottles <= 0) {
            Alert.alert('Error', 'Please enter a valid number of bottles.');
            return;
        }

        setLoading(true);
        try {
            const token = await AsyncStorage.getItem('partner_token');
            if (!token) {
                Alert.alert('Authentication failed', 'Please log in again.');
                navigation.navigate('LoginScreen');
                return;
            }

            const apiEndpoint = `${API_BASE_URL}/partner/orders`;
            const response = await axios.post(apiEndpoint, {
                store_id: partnerStoreId,
                order_details: bottles.toString(),
                total_amount: totalAmount,
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.status !== 200 && response.status !== 201) {
                throw new Error(`Failed to place order: ${response.data.detail || response.statusText}`);
            }

            const newOrder = response.data;
            setMyOrders(prevOrders => [newOrder, ...prevOrders]);
            setFilteredOrders(prevFiltered => [newOrder, ...prevFiltered]);
            setTotalOrders(prevTotal => prevTotal + 1);

            Alert.alert('Success', `Order for ${bottles} bottles placed successfully!`);
            setBottlesToOrder('');
            setOrderAmount(0);
            setCurrentTab('myOrders');
        } catch (error: unknown) {
            if (error instanceof Error) {
                Alert.alert('Error', error.message);
            } else {
                Alert.alert('Error', 'An unknown error occurred.');
            }
        } finally {
            setLoading(false);
        }
    };

    const renderDashboard = () => (
        <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.cardContainer}>
                <Text style={styles.sectionTitle}>Performance Overview</Text>

                <View style={styles.kpiRow}>
                    <Card label="Total Orders" value={totalOrders.toString()} icon="📦" onPress={() => handleSelectTab('myOrders')} />
                    <Card label="Delivered Orders" value={deliveredOrders.toString()} icon="✅" onPress={() => handleSelectTab('myOrders')} />
                </View>

                <View style={styles.kpiRow}>
                    <Card label="Pending Orders" value={pendingOrders.toString()} icon="⏳" onPress={() => handleSelectTab('myOrders')} />
                    <Card label="Today's Orders" value={todayOrders.toString()} icon="📅" onPress={() => handleSelectTab('myOrders')} />
                </View>

                <View style={styles.kpiRow}>
                    <Card label="Delivered Today" value={deliveredToday.toString()} icon="🚚" onPress={() => handleSelectTab('myOrders')} />
                    <Card label="Delivered This Month" value={deliveredThisMonth.toString()} icon="🗓️" onPress={() => handleSelectTab('myOrders')} />
                </View>

                <View style={styles.kpiRow}>
                    <Card label="New Complaints" value={newComplaints.toString()} icon="⚠️" onPress={() => handleSelectTab('complaints')} />
                    <Card label="Empty Bottles" value={emptyBottleCount.toString()} icon="♻️" onPress={() => handleSelectTab('emptyBottles')} />
                </View>

                <View style={styles.kpiRow}>
                    <Card
                        label="Pending Your Complaints"
                        value={pendingYourComplaints.toString()}
                        icon="📝"
                        onPress={() => handleSelectTab('complaints')}
                    />
                    <Card
                        label="Pending Delivery Complaints"
                        value={pendingDeliveryComplaints.toString()}
                        icon="🚚"
                        onPress={() => handleSelectTab('complaints')}
                    />
                </View>
            </View>
        </ScrollView>
    );


    const renderMyOrders = () => (
        <View style={styles.listContainer}>
            <TouchableOpacity onPress={() => setCurrentTab('dashboard')} style={styles.backButton}>
                <Text style={styles.backButtonText}>← Back to Dashboard</Text>
            </TouchableOpacity>
            <Text style={styles.sectionTitle}>My Orders</Text>
            <View style={styles.formCard}>
                <Text style={styles.formTitle}>Search Orders by Date</Text>
                <View style={styles.datePickerRow}>
                    <TouchableOpacity style={[styles.datePickerInput, { flex: 0.45 }]} onPress={showStartDatePicker}>
                        <Text style={styles.datePickerText}>{startDate ? startDate.toLocaleDateString() : 'Start Date'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.datePickerInput, { flex: 0.45 }]} onPress={showEndDatePicker}>
                        <Text style={styles.datePickerText}>{endDate ? endDate.toLocaleDateString() : 'End Date'}</Text>
                    </TouchableOpacity>
                    {(startDate || endDate) && (
                        <TouchableOpacity style={styles.clearButton} onPress={handleClearDates}>
                            <Text style={styles.clearButtonText}>✕</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
            <DateTimePickerModal
                isVisible={isStartDatePickerVisible}
                mode="date"
                onConfirm={handleConfirmStartDate}
                onCancel={hideStartDatePicker}
            />
            <DateTimePickerModal
                isVisible={isEndDatePickerVisible}
                mode="date"
                onConfirm={handleConfirmEndDate}
                onCancel={hideEndDatePicker}
            />
            <TouchableOpacity style={[styles.button, styles.exportButton]} onPress={handleExportOrders} disabled={loading}>
                {loading ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.buttonText}>Export All Orders</Text>
                )}
            </TouchableOpacity>
            <View style={styles.itemCard}>
                <Text style={styles.itemTitle}>All Orders</Text>
                {filteredOrders.length === 0 ? (
                    <Text style={styles.noDataText}>No orders found for the selected dates.</Text>
                ) : (
                    <FlatList<Order>
                        data={filteredOrders}
                        keyExtractor={item => item.id}
                        renderItem={({ item: order }) => (
                            <View style={styles.orderListItem}>
                                <View style={styles.itemHeader}>
                                    <Text style={styles.orderIdText}>Order ID: {order.id}</Text>
                                    <Text style={[styles.statusBadge, order.status === 'Delivered' ? styles.statusDelivered : order.status === 'In Transit' ? styles.statusInTransit : styles.statusPending]}>{order.status}</Text>
                                </View>
                                {order.orderDate && (
                                    <Text style={styles.itemDetails}>Date: {new Date(order.orderDate).toLocaleDateString()}</Text>
                                )}
                            </View>
                        )}
                    />
                )}
            </View>
        </View>
    );

    const renderPlaceOrder = () => (
        <ScrollView contentContainerStyle={styles.scrollContent}>
            <TouchableOpacity onPress={() => setCurrentTab('dashboard')} style={styles.backButton}>
                <Text style={styles.backButtonText}>← Back to Dashboard</Text>
            </TouchableOpacity>
            <View style={styles.formCard}>
                <Text style={styles.sectionTitle}>Place a New Order</Text>
                <Text style={styles.itemDetails}>
                    Price per bottle: ₹42
                </Text>
                <Text style={styles.formTitle}>Number of Bottles</Text>
                <TextInput
                    style={styles.textInput}
                    placeholder="Enter number of bottles"
                    keyboardType="numeric"
                    placeholderTextColor="#9CA3AF"
                    value={bottlesToOrder}
                    onChangeText={(text) => {
                        setBottlesToOrder(text);
                        const numBottles = parseInt(text, 10);
                        if (!isNaN(numBottles) && numBottles > 0) {
                            setOrderAmount(numBottles * 42);
                        } else {
                            setOrderAmount(0);
                        }
                    }}
                />
                <Text style={styles.formTitle}>Total Amount</Text>
                <Text style={styles.totalAmountText}>₹{orderAmount}</Text>
                <TouchableOpacity
                    onPress={handlePlaceOrder}
                    style={[styles.button, styles.createButton]}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.buttonText}>Submit Order</Text>
                    )}
                </TouchableOpacity>
            </View>
        </ScrollView>
    );

    const renderComplaints = () => (
        <ScrollView contentContainerStyle={styles.scrollContent}>
            <TouchableOpacity onPress={() => setCurrentTab('dashboard')} style={styles.backButton}>
                <Text style={styles.backButtonText}>← Back to Dashboard</Text>
            </TouchableOpacity>
            <View style={styles.cardContainer}>
                <Text style={styles.sectionTitle}>Complaints</Text>

                <View style={styles.formCard}>
                    <Text style={styles.formTitle}>Raise a New Complaint</Text>
                    <TextInput
                        style={styles.textInput}
                        placeholder="Complaint Subject"
                        placeholderTextColor="#9CA3AF"
                        value={newComplaintSubject}
                        onChangeText={setNewComplaintSubject}
                    />
                    <TextInput
                        style={styles.textInputArea}
                        placeholder="Complaint Description"
                        placeholderTextColor="#9CA3AF"
                        multiline
                        numberOfLines={4}
                        value={newComplaintDescription}
                        onChangeText={setNewComplaintDescription}
                    />
                    <TouchableOpacity
                        onPress={handleRaiseComplaint}
                        style={[styles.button, styles.createButton]}
                    >
                        <Text style={styles.buttonText}>Raise Complaint</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.complaintSection}>
                    <Text style={styles.itemTitle}>Complaints Raised by You</Text>
                    {complaintsRaised.length === 0 ? (
                        <Text style={styles.noDataText}>No complaints raised by you.</Text>
                    ) : (
                        complaintsRaised.map((c: ComplaintOut) => (
                            <View
                                key={c.id}
                                style={[
                                    styles.itemCard,
                                    c.status === "resolved" && styles.resolvedCard,
                                ]}
                            >
                                <View style={styles.itemHeader}>
                                    <Text style={styles.itemTitle}>
                                        {c.subject}{" "}
                                        <Text style={{ fontSize: 12, color: "#6B7280" }}>
                                            (ID: {c.id})
                                        </Text>
                                    </Text>
                                    <Text
                                        style={[
                                            styles.statusBadge,
                                            c.status === "pending"
                                                ? styles.statusPending
                                                : styles.statusDelivered,
                                        ]}
                                    >
                                        {c.status}
                                    </Text>
                                </View>
                                <Text style={styles.itemDetails}>{c.description}</Text>
                                <Text style={styles.itemDetails}>
                                    Raised to: {c.assigned_to.full_name}
                                </Text>
                                {c.solution && (
                                    <Text
                                        style={[
                                            styles.itemDetails,
                                            {
                                                marginTop: 10,
                                                fontStyle: "italic",
                                                color: "#10B981",
                                            },
                                        ]}
                                    >
                                        Solution: {c.solution}
                                    </Text>
                                )}
                            </View>
                        ))
                    )}
                </View>

                <View style={styles.complaintSection}>
                    <Text style={styles.itemTitle}>Complaints Assigned to You</Text>
                    {complaintsAssigned.length === 0 ? (
                        <Text style={styles.noDataText}>
                            No complaints from delivery partners.
                        </Text>
                    ) : (
                        complaintsAssigned.map((c: ComplaintOut) => (
                            <View
                                key={c.id}
                                style={[
                                    styles.itemCard,
                                    c.status === "resolved" && styles.resolvedCard,
                                ]}
                            >
                                <View style={styles.itemHeader}>
                                    <Text style={styles.itemTitle}>
                                        {c.subject}{" "}
                                        <Text style={{ fontSize: 12, color: "#6B7280" }}>
                                            (ID: {c.id})
                                        </Text>
                                    </Text>
                                    <Text
                                        style={[
                                            styles.statusBadge,
                                            c.status === "pending"
                                                ? styles.statusPending
                                                : styles.statusDelivered,
                                        ]}
                                    >
                                        {c.status}
                                    </Text>
                                </View>
                                <Text style={styles.itemDetails}>{c.description}</Text>
                                <Text style={styles.itemDetails}>
                                    Raised by: {c.created_by.full_name}
                                </Text>
                                {c.solution && (
                                    <Text
                                        style={[
                                            styles.itemDetails,
                                            {
                                                marginTop: 10,
                                                fontStyle: "italic",
                                                color: "#10B981",
                                            },
                                        ]}
                                    >
                                        Solution: {c.solution}
                                    </Text>
                                )}
                            </View>
                        ))
                    )}
                </View>
            </View>
        </ScrollView>
    );


    const renderEmptyBottles = () => (
        <ScrollView contentContainerStyle={styles.scrollContent}>
            <TouchableOpacity onPress={() => setCurrentTab('dashboard')} style={styles.backButton}>
                <Text style={styles.backButtonText}>← Back to Dashboard</Text>
            </TouchableOpacity>
            <View style={styles.cardContainer}>
                <Text style={styles.sectionTitle}>Empty Bottle Management</Text>
                <View style={styles.formCard}>
                    <Text style={styles.formTitle}>Current Empty Bottles</Text>
                    <Text style={styles.emptyBottleCountText}>{emptyBottleCount}</Text>
                    <Text style={styles.itemDetails}>
                        This is the current count of empty bottles you have in your inventory. This count is used to manage pickups.
                    </Text>
                </View>
            </View>
        </ScrollView>
    );


    const renderTestReports = () => (
        <View style={styles.listContainer}>
            <TouchableOpacity onPress={() => setCurrentTab('dashboard')} style={styles.backButton}>
                <Text style={styles.backButtonText}>← Back to Dashboard</Text>
            </TouchableOpacity>
            <Text style={styles.sectionTitle}>Test Reports</Text>
            {reportsLoading ? (
                <ActivityIndicator size="large" color="#4F46E5" style={styles.loadingContainer} />
            ) : reports.length === 0 ? (
                <Text style={styles.noDataText}>No reports available at this time.</Text>
            ) : (
                <FlatList
                    data={reports}
                    keyExtractor={item => item.id.toString()}
                    renderItem={({ item: report }: { item: ReportOut }) => (
                        <View style={styles.itemCard}>
                            <View style={styles.itemHeader}>
                                <Text style={styles.itemTitle}>Report ID: {report.id}</Text>
                            </View>
                            <Text style={styles.itemDetails}>
                                Date: {new Date(report.report_date).toLocaleDateString()}
                            </Text>
                            <TouchableOpacity
                                onPress={() => Linking.openURL(report.file_path)}
                                style={[styles.button, styles.createButton]}
                            >
                                <Text style={styles.buttonText}>View PDF</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                />
            )}
        </View>
    );

    const renderMainContent = () => {
        if (loading) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#4F46E5" />
                    <Text style={styles.loadingText}>Loading...</Text>
                </View>
            );
        }
        switch (currentTab) {
            case 'dashboard':
                return renderDashboard();
            case 'myOrders':
                return renderMyOrders();
            case 'placeOrder':
                return renderPlaceOrder();
            case 'complaints':
                return renderComplaints();
            case 'emptyBottles':
                return renderEmptyBottles();
            case 'testReports':
                return renderTestReports();
            default:
                return <Text style={styles.errorText}>Something went wrong!</Text>;
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => setIsSidebarOpen(true)} style={styles.hamburgerMenu}>
                    <Text style={styles.hamburgerIcon}>☰</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Partner Dashboard</Text>
            </View>

            {renderMainContent()}

            <Modal visible={isSidebarOpen} transparent={true} animationType="fade" onRequestClose={() => setIsSidebarOpen(false)}>
                <View style={styles.modalOverlay}>
                    <Sidebar currentTab={currentTab} onSelectTab={handleSelectTab} onClose={() => setIsSidebarOpen(false)} onLogout={handleLogout} />
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#F3F4F6',
    },
    header: {
        backgroundColor: '#4F46E5',
        paddingVertical: 16,
        paddingHorizontal: 20,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 5,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        flex: 1,
        textAlign: 'center',
    },
    hamburgerMenu: {
        padding: 15,
    },
    hamburgerIcon: {
        fontSize: 28,
        color: '#fff',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    sidebarContainer: {
        width: '75%',
        height: '100%',
        backgroundColor: '#fff',
        paddingTop: 50,
        borderTopRightRadius: 20,
        borderBottomRightRadius: 20,
        justifyContent: 'space-between',
    },
    closeButton: {
        alignSelf: 'flex-end',
        paddingHorizontal: 20,
        paddingBottom: 10,
    },
    closeButtonText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#6B7280',
    },
    sidebarHeader: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    sidebarHeaderTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1F2937',
    },
    sidebarItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 18,
        paddingHorizontal: 20,
    },
    sidebarItemActive: {
        backgroundColor: '#F3F4F6',
        borderLeftWidth: 4,
        borderLeftColor: '#4F46E5',
    },
    sidebarIcon: {
        fontSize: 22,
        marginRight: 15,
    },
    sidebarText: {
        fontSize: 18,
        fontWeight: '500',
        color: '#6B7280',
    },
    sidebarTextActive: {
        fontWeight: 'bold',
        color: '#4F46E5',
    },
    scrollContent: {
        flexGrow: 1,
        padding: 10,
    },
    listContainer: {
        flex: 1,
        padding: 10,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 300,
    },
    loadingText: {
        fontSize: 18,
        color: '#4F46E5',
        fontWeight: 'bold',
        marginTop: 10,
    },
    cardContainer: {
        padding: 10,
    },
    sectionTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1F2937',
        marginBottom: 20,
        textAlign: 'center',
    },
    kpiRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    card: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 20,
        marginHorizontal: 5,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 5,
    },
    cardIcon: {
        fontSize: 28,
        marginBottom: 8,
    },
    cardLabel: {
        fontSize: 14,
        color: '#6B7280',
        fontWeight: '600',
        textAlign: 'center',
    },
    cardValue: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#1F2937',
        marginTop: 5,
    },
    itemCard: {
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 20,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 5,
    },
    errorCard: {
        backgroundColor: '#FEE2E2',
        borderColor: '#EF4444',
        borderWidth: 1,
    },
    formCard: {
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 20,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    formTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1F2937',
        marginBottom: 15,
    },
    textInput: {
        height: 50,
        borderColor: '#D1D5DB',
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 15,
        marginBottom: 10,
        backgroundColor: '#F9FAFB',
        color: '#1F2937',
    },
    textInputArea: {
        height: 100,
        borderColor: '#D1D5DB',
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 15,
        marginBottom: 10,
        backgroundColor: '#F9FAFB',
        color: '#1F2937',
        textAlignVertical: 'top',
    },
    button: {
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
        width: '100%',
        alignSelf: 'center',
    },
    createButton: {
        backgroundColor: '#4F46E5',
        alignItems: 'center',
        marginTop: 15,
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
        textAlign: 'center',
    },
    noDataText: {
        textAlign: 'center',
        color: '#6B7280',
        fontStyle: 'italic',
        padding: 20,
    },
    datePickerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    datePickerInput: {
        height: 50,
        borderColor: '#D1D5DB',
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 15,
        backgroundColor: '#F9FAFB',
        justifyContent: 'center',
        marginHorizontal: 5,
        flex: 0.45,
    },
    datePickerText: {
        color: '#1F2937',
    },
    clearButton: {
        height: 50,
        width: 50,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 25,
        backgroundColor: '#EF4444',
        marginLeft: 5,
    },
    clearButtonText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    orderListItem: {
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    itemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    itemTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1F2937',
    },
    orderIdText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1F2937',
    },
    statusBadge: {
        fontSize: 12,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        color: '#fff',
        fontWeight: 'bold',
    },
    statusDelivered: {
        backgroundColor: '#10B981',
    },
    statusInTransit: {
        backgroundColor: '#F59E0B',
    },
    statusPending: {
        backgroundColor: '#EF4444',
    },
    itemDetails: {
        fontSize: 14,
        color: '#4B5563',
        lineHeight: 22,
    },
    resolvedCard: {
        backgroundColor: '#D1FAE5',
        borderColor: '#10B981',
        borderWidth: 1,
    },
    complaintSection: {
        marginTop: 20,
    },
    emptyBottleCountText: {
        fontSize: 48,
        fontWeight: 'bold',
        color: '#4F46E5',
        textAlign: 'center',
        paddingVertical: 2
    },
    logoutButton: {
        display: 'none',
    },
    logoutButtonSidebar: {
        marginTop: 20,
        paddingVertical: 15,
        backgroundColor: '#EF4444',
        alignItems: 'center',
        marginHorizontal: 20,
        borderRadius: 10,
        marginBottom: 20,
    },
    logoutButtonTextSidebar: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    logo: {
        width: 150,
        height: 150,
        resizeMode: 'contain',
        alignSelf: 'center',
        marginBottom: 20,
    },
    logoContainer: {
        padding: 20,
    },
    headerLogoutButton: {
        paddingVertical: 10,
        paddingHorizontal: 15,
        backgroundColor: '#EF4444',
        borderRadius: 20,
    },
    headerLogoutText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    totalAmountText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#4F46E5',
        textAlign: 'center',
        marginTop: 10,
    },
    errorText: {
        fontSize: 16,
        color: 'red',
        textAlign: 'center',
        marginTop: 20,
    },
    exportButton: {
        backgroundColor: '#10B981',
        marginTop: 10,
        marginBottom: 20,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        padding: 8,
    },
    backButtonText: {
        color: '#4F46E5',
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 5,
    },
});

export default PartnerDashboard;