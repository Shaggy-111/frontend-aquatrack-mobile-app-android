import React, { useState, useEffect } from 'react';
import {
    SafeAreaView,
    ScrollView,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    StatusBar,
    Dimensions,
    Alert,
    ActivityIndicator,
    Linking,
    Modal,
    TextInput,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { RouteProp, useIsFocused } from '@react-navigation/native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';


// --- Configuration ---
const API_BASE_URL = 'https://aquatrack-backend.fly.dev';
const SUPERADMIN_ID = 1;

// --- Define types for the data structures ---
interface PartnerAPIResponse {
    id: number;
    full_name: string;
    email: string;
    stores: StoreAPIResponse[];
}

interface StoreAPIResponse {
    id: number;
    store_name: string;
}

interface Partner {
    id: string;
    name: string;
    vehicle: string;
    status: string;
}

interface BackendOrder {
    id: number;
    status: string;
    order_details: string;
    total_amount: number;
    created_at: string;
    updated_at: string;
    partner_name: string;
    store_name: string;
    delivery_person_name: string;
    partner: {
        email: string;
        full_name: string;
        mobile_number: string;
    };
    store: {
        id: number;
        store_name: string;
        address: string;
        city: string;
        state: string;
        zip_code: string;
    };
    delivery_person: {
        email: string;
        full_name: string;
        mobile_number: string;
    };
}

interface AssignedBottle {
    qr_code: string;
    status: string;
}

interface ScannedBottle {
    bottleId: string;
    storeId: string;
    scanDate: string;
}

interface StoreDropdownItem {
    id: number;
    store_name: string;
    owner_id: number;
}

interface MyComplaint {
    id: number;
    subject: string;
    description: string;
    status: string;
    solution: string | null;
    created_at: string;
    assigned_to: {
        full_name: string;
        email: string;
    };
}

// --- Tab Navigator Params ---
export type DeliveryPartnerTabParamList = {
    Dashboard: undefined;
    Pending: { accessToken: string | null };
    Delivered: { accessToken: string | null };
    Scan: { accessToken: string | null };
    Complaints: { accessToken: string | null };
};

const Tab = createBottomTabNavigator<DeliveryPartnerTabParamList>();

// --- Reusable KPI Card Component with Emojis ---
const KpiCard = ({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) => (
    <View style={[styles.kpiCard, { borderLeftColor: color }]}>
        <Text style={styles.kpiIcon}>{icon}</Text>
        <Text style={styles.kpiValue}>{value}</Text>
        <Text style={styles.kpiLabel}>{label}</Text>
    </View>
);

// --- Updated Dashboard Overview Screen ---
const DashboardScreen: React.FC = () => {
    const [stats, setStats] = useState({
        totalOrders: 0,
        deliveredOrders: 0,
        pendingOrders: 0,
        todayDelivered: 0,
        pendingComplaints: 0,
    });
    const [isLoading, setIsLoading] = useState(true);
    const isFocused = useIsFocused();

    const fetchDashboardData = async () => {
        setIsLoading(true);
        try {
            const token = await AsyncStorage.getItem('deliveryPartnerToken');
            if (!token) {
                setIsLoading(false);
                return;
            }

            // Corrected API endpoint URLs
            const ordersResponse = await axios.get(
                `${API_BASE_URL}/partners/partners/delivery-partner/me/orders`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            const allOrders = ordersResponse.data;
            const delivered = allOrders.filter((order: any) => order.status === "delivered");
            const pending = allOrders.filter((order: any) => order.status !== "delivered");
            const today = new Date().toISOString().slice(0, 10);
            const todayDelivered = delivered.filter((order: any) => {
                const deliveredDate = new Date(order.updated_at).toISOString().slice(0, 10);
                return deliveredDate === today;
            }).length;

            const complaintsResponse = await axios.get(
                `${API_BASE_URL}/complaints/complaints/me`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            const pendingComplaintsCount = complaintsResponse.data.filter((c: any) => c.status === "pending").length;

            setStats({
                totalOrders: allOrders.length,
                deliveredOrders: delivered.length,
                pendingOrders: pending.length,
                todayDelivered: todayDelivered,
                pendingComplaints: pendingComplaintsCount,
            });

        } catch (error) {
            console.error("Failed to fetch dashboard data:", error);
            Alert.alert(
                "Error",
                `Failed to load dashboard data. Please check your network and API endpoint URLs. ` +
                (axios.isAxiosError(error) ? `AxiosError: ${error.message}` : '')
            );
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isFocused) {
            fetchDashboardData();
        }
    }, [isFocused]);

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3b2f5b" />
                <Text style={styles.loadingText}>Loading dashboard data...</Text>
            </View>
        );
    }

    return (
        <ScrollView style={styles.scrollViewContent}>
            <View style={styles.dashboardContainer}>
                <Text style={styles.dashboardTitle}>Delivery Dashboard</Text>
                <View style={styles.kpiGrid}>
                    <KpiCard
                        label="Total Orders"
                        value={stats.totalOrders.toString()}
                        icon="📦"
                        color="#4F46E5"
                    />
                    <KpiCard
                        label="Delivered Orders"
                        value={stats.deliveredOrders.toString()}
                        icon="✅"
                        color="#10B981"
                    />
                    <KpiCard
                        label="Pending Orders"
                        value={stats.pendingOrders.toString()}
                        icon="⏳"
                        color="#F59E0B"
                    />
                    <KpiCard
                        label="Today's Deliveries"
                        value={stats.todayDelivered.toString()}
                        icon="🚚"
                        color="#22C55E"
                    />
                    <KpiCard
                        label="Bottles Scanned"
                        value="Coming Soon" // Updated from N/A
                        icon="🔎"
                        color="#3B82F6"
                    />
                    <KpiCard
                        label="Pending Complaints"
                        value={stats.pendingComplaints.toString()}
                        icon="🚨"
                        color="#EF4444"
                    />
                </View>
            </View>
        </ScrollView>
    );
};

// --- Pending Orders Screen ---
type PendingOrdersScreenProps = {
    route: RouteProp<DeliveryPartnerTabParamList, 'Pending'>;
};

const PendingOrdersScreen: React.FC<PendingOrdersScreenProps> = ({ route }) => {
    const { accessToken } = route.params;
    const isFocused = useIsFocused();
    const [pendingOrders, setPendingOrders] = useState<BackendOrder[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchPendingOrders = async () => {
        setIsLoading(true);
        try {
            if (!accessToken) throw new Error("Access token is missing.");

            const response = await axios.get(
                `${API_BASE_URL}/partners/partners/delivery-partner/me/orders`,
                {
                    headers: { Authorization: `Bearer ${accessToken}` },
                }
            );

            const activeOrders = response.data.filter(
                (order: any) => order.status !== "delivered"
            );
            setPendingOrders(activeOrders);

        } catch (error) {
            console.error("Failed to fetch pending orders:", error);
            Alert.alert("Error", "Failed to load pending orders.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleMarkAsDelivered = async (orderId: number) => {
        try {
            await axios.put(
                `${API_BASE_URL}/partners/partners/delivery-partner/orders/${orderId}`,
                { status: "delivered" },
                { headers: { Authorization: `Bearer ${accessToken}` } }
            );
            Alert.alert("Success", `Order ${orderId} marked as delivered.`);
            fetchPendingOrders();
        } catch (error) {
            console.error("Failed to update order status:", error);
            Alert.alert("Error", "Failed to mark order as delivered.");
        }
    };

    useEffect(() => {
        if (isFocused && accessToken) {
            fetchPendingOrders();
        }
    }, [isFocused, accessToken]);

    const handleCallCustomer = (phoneNumber: string) => {
        if (phoneNumber) {
            Linking.openURL(`tel:${phoneNumber}`);
        } else {
            Alert.alert("Error", "Customer phone number not available.");
        }
    };

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3b2f5b" />
                <Text style={styles.loadingText}>Loading assigned orders...</Text>
            </View>
        );
    }

    return (
        <ScrollView style={styles.scrollViewContent}>
            <View style={styles.section}>
                {pendingOrders.length > 0 ? (
                    pendingOrders.map((order) => (
                        <View key={order.id} style={styles.orderCardPending}>
                            <View style={styles.orderCardHeader}>
                                <Text style={styles.orderId}>Order ID: {order.id}</Text>
                                <TouchableOpacity
                                    onPress={() => handleMarkAsDelivered(order.id)}
                                    style={styles.deliveredButton}
                                >
                                    <Text style={styles.deliveredButtonText}>Delivered</Text>
                                </TouchableOpacity>
                            </View>
                            <Text style={styles.orderText}>
                                partner: {order.partner?.full_name || "N/A"}
                            </Text>
                            <Text style={styles.orderText}>
                                store: {order.store?.store_name || "N/A"}
                            </Text>
                            <Text style={styles.orderText}>
                                Items: {order.order_details || "N/A"}
                            </Text>
                            <View style={styles.buttonContainer}>
                                <TouchableOpacity
                                    onPress={() => handleCallCustomer(order.delivery_person?.mobile_number)}
                                    style={styles.callButton}
                                >
                                    <Text style={styles.callButtonIcon}>📞</Text>
                                    <Text style={styles.callButtonText}>Call Customer</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))
                ) : (
                    <Text style={styles.noOrdersText}>No pending orders. 🎉</Text>
                )}
            </View>
        </ScrollView>
    );
};
// --- Delivered Orders Screen ---
type DeliveredOrdersScreenProps = {
    route: RouteProp<DeliveryPartnerTabParamList, 'Delivered'>;
};

const DeliveredOrdersScreen: React.FC<DeliveredOrdersScreenProps> = ({ route }) => {
    const { accessToken } = route.params;
    const isFocused = useIsFocused();
    const [deliveredOrders, setDeliveredOrders] = useState<BackendOrder[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchDeliveredOrders = async () => {
        console.log('Fetching delivered orders with token:', accessToken);
        setIsLoading(true);
        try {
            if (!accessToken) throw new Error('Access token is missing.');

            const response = await axios.get(`${API_BASE_URL}/partners/partners/delivery-partner/me/orders`, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });

            const completedOrders = response.data.filter((order: any) => order.status === 'delivered');
            setDeliveredOrders(completedOrders);

        } catch (error) {
            console.error('Failed to fetch delivered orders:', error);
            Alert.alert('Error', 'Failed to load delivered orders.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isFocused && accessToken) fetchDeliveredOrders();
    }, [isFocused, accessToken]);

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3b2f5b" />
                <Text style={styles.loadingText}>Loading delivered orders...</Text>
            </View>
        );
    }

    return (
        <ScrollView style={styles.scrollViewContent}>
            <View style={styles.section}>
                {deliveredOrders.length > 0 ? (
                    deliveredOrders.map(order => (
                        <View key={order.id} style={styles.orderCardDelivered}>
                            <Text style={styles.orderId}>Order ID: {order.id}</Text>
                            <Text style={styles.orderText}>Customer: {order.partner_name || "N/A"}</Text>
                            <Text style={styles.orderText}>Store: {order.store_name || "N/A"}</Text>
                            <Text style={styles.orderText}>Delivered On: {order.updated_at ? new Date(order.updated_at).toLocaleString() : 'N/A'}</Text>
                        </View>
                    ))
                ) : (
                    <Text style={styles.noOrdersText}>No delivered orders yet.</Text>
                )}
            </View>
        </ScrollView>
    );
};

// --- QR Scan Screen with API Integration ---
type QRScanScreenProps = {
    route: RouteProp<DeliveryPartnerTabParamList, 'Scan'>;
};

const QRScanScreen: React.FC<QRScanScreenProps> = ({ route }) => {
    const { accessToken } = route.params;
    const isFocused = useIsFocused();
    const [scanStatus, setScanStatus] = useState<string>('Ready to scan');
    const [isLoading, setIsLoading] = useState(false);
    const [bottleData, setBottleData] = useState<{ qr_code: string, status: string } | null>(null);
    const [assignedStores, setAssignedStores] = useState<{ id: number; store_name: string }[]>([]);
    const [showStoreSelection, setShowStoreSelection] = useState(false);
    const [assignedBottles, setAssignedBottles] = useState<AssignedBottle[]>([]);

    useEffect(() => {
        if (isFocused && accessToken) {
            fetchAssignedBottles();
        }
    }, [isFocused, accessToken]);

    const fetchAssignedBottles = async () => {
        setIsLoading(true);
        try {
            const bottlesResponse = await axios.get(
                `${API_BASE_URL}/bottle/my-bottles`,
                { headers: { Authorization: `Bearer ${accessToken}` } }
            );
            setAssignedBottles(bottlesResponse.data);
            setScanStatus('Please select a bottle from the list or scan a new one.');
        } catch (error) {
            console.error("Failed to fetch assigned bottles:", error);
            Alert.alert("Error", `Failed to load your assigned bottles. ${axios.isAxiosError(error) ? error.response?.data?.detail : ''}`);
            setScanStatus('Failed to load assigned bottles.');
        } finally {
            setIsLoading(false);
        }
    };


    const handleQRScan = async (qrCode: string) => {
        setIsLoading(true);
        setBottleData(null);
        setShowStoreSelection(false);
        setScanStatus(`Checking status for QR code: ${qrCode}...`);

        try {
            const statusResponse = await axios.get(`${API_BASE_URL}/bottle/status/${qrCode}`, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });

            const { status } = statusResponse.data;
            setBottleData({ qr_code: qrCode, status });
            setScanStatus(`Bottle status: ${status}. Please select an action.`);

        } catch (error) {
            console.error("QR Status API call failed:", error);
            Alert.alert('Error', `Failed to get bottle status: ${axios.isAxiosError(error) ? error.response?.data?.detail : 'An unknown error occurred.'}`);
            setScanStatus('Scan failed. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAssignButtonPress = async () => {
        setIsLoading(true);
        try {
            const ordersResponse = await axios.get(`${API_BASE_URL}/partners/partners/delivery-partner/me/orders`, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });

            const pendingOrders = ordersResponse.data.filter((order: BackendOrder) =>
                order.status !== "delivered" && order.store?.id
            );

            const stores = pendingOrders.reduce((uniqueStores: { id: number; store_name: string }[], order: BackendOrder) => {
                const storeId = order.store.id;
                const storeName = order.store.store_name;

                if (!uniqueStores.some((s: { id: number; store_name: string }) => s.id === storeId)) {
                    uniqueStores.push({ id: storeId, store_name: storeName });
                }
                return uniqueStores;
            }, []);

            setAssignedStores(stores);
            setShowStoreSelection(true);
            setScanStatus('Please select a store to assign the bottle.');

        } catch (error) {
            console.error('Failed to fetch assigned stores:', error);
            Alert.alert('Error', 'Failed to get a list of stores for assignment.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAssignToStore = async (storeId: number) => {
        if (!bottleData) {
            Alert.alert('Error', 'No bottle scanned to assign.');
            return;
        }

        setIsLoading(true);
        setShowStoreSelection(false);
        try {
            await axios.post(
                `${API_BASE_URL}/bottle/assign/store`,
                { qr_code: bottleData.qr_code, to_location_id: storeId },
                { headers: { Authorization: `Bearer ${accessToken}` } }
            );
            Alert.alert('Success', `Bottle ${bottleData.qr_code} assigned to store!`);
            setScanStatus('Assignment successful!');
            setBottleData(null);

        } catch (error) {
            console.error("API call for assign failed:", error);
            Alert.alert('Error', `Failed to assign bottle: ${axios.isAxiosError(error) ? error.response?.data?.detail : 'An unknown error occurred.'}`);
            setScanStatus('Assignment failed. Try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleWarehouseSubmit = async (qrCode: string) => {
        setIsLoading(true);
        try {
            await axios.post(
                `${API_BASE_URL}/bottle/collect/warehouse`,
                { qr_code: qrCode },
                { headers: { Authorization: `Bearer ${accessToken}` } }
            );
            Alert.alert('Success', `Bottle ${qrCode} submitted to warehouse successfully!`);
            setScanStatus('Submission successful!');
            setBottleData(null);
        } catch (error) {
            console.error("API call for warehouse submit failed:", error);
            Alert.alert('Error', `Failed to submit bottle: ${axios.isAxiosError(error) ? error.response?.data?.detail : 'An unknown error occurred.'}`);
            setScanStatus('Submission failed. Try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCollectFromStore = async (qrCode: string) => {
        setIsLoading(true);
        try {
            const storeId = 456;

            await axios.post(
                `${API_BASE_URL}/bottle/collect/store`,
                { qr_code: qrCode, store_id: storeId },
                { headers: { Authorization: `Bearer ${accessToken}` } }
            );
            Alert.alert('Success', `Bottle ${qrCode} collected from store successfully!`);
            setScanStatus('Collection successful!');
            setBottleData(null);
        } catch (error) {
            console.error("API call for collect failed:", error);
            Alert.alert('Error', `Failed to collect bottle: ${axios.isAxiosError(error) ? error.response?.data?.detail : 'An unknown error occurred.'}`);
            setScanStatus('Collection failed. Try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const openQRScanner = () => {
        Alert.prompt(
            "Enter QR Code UUID",
            "Please enter the bottle's UUID to proceed.",
            (qrCode) => {
                if (qrCode) {
                    handleQRScan(qrCode);
                }
            }
        );
    };

    return (
        <ScrollView contentContainerStyle={styles.scrollViewContent}>
            <View style={styles.qrScanView}>
                <Text style={styles.qrScanTitle}>Manage Assigned Bottles</Text>

                {isLoading ? (
                    <ActivityIndicator size="large" color="#3b2f5b" style={{ marginTop: 20 }} />
                ) : (
                    <>
                        {assignedBottles.length > 0 && !bottleData && !showStoreSelection ? (
                            <View style={styles.assignedBottlesContainer}>
                                <Text style={styles.listHeader}>Your Assigned Bottles</Text>
                                {assignedBottles.map((bottle, index) => (
                                    <TouchableOpacity
                                        key={index}
                                        style={styles.assignedBottleItem}
                                        onPress={() => handleQRScan(bottle.qr_code)}
                                    >
                                        <Text style={styles.bottleQrText}>{bottle.qr_code}</Text>
                                        <Text style={styles.bottleStatusText}>Status: {bottle.status}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        ) : (
                            !bottleData && !showStoreSelection && (
                                <Text style={styles.noBottlesText}>No bottles are currently assigned to you. 🥳</Text>
                            )
                        )}

                        {!bottleData && !showStoreSelection && (
                            <TouchableOpacity
                                onPress={openQRScanner}
                                style={styles.scanButton}
                            >
                                <Text style={styles.scanButtonIcon}>🔍</Text>
                                <Text style={styles.scanButtonText}>Scan a New Bottle</Text>
                            </TouchableOpacity>
                        )}
                    </>
                )}

                <Text style={styles.scanStatusText}>{scanStatus}</Text>

                {bottleData && !showStoreSelection && (
                    <View style={styles.actionButtonsContainer}>
                        {bottleData.status === 'WITH_DELIVERY' && (
                            <>
                                <Text style={styles.actionPrompt}>Choose an action:</Text>
                                <TouchableOpacity
                                    onPress={() => handleAssignButtonPress()}
                                    style={[styles.actionButton, styles.assignButton]}
                                    disabled={isLoading}
                                >
                                    <Text style={styles.actionButtonIcon}>➡️</Text>
                                    <Text style={styles.actionButtonText}>Assign to Store</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => handleWarehouseSubmit(bottleData.qr_code)}
                                    style={[styles.actionButton, styles.warehouseButton]}
                                    disabled={isLoading}
                                >
                                    <Text style={styles.actionButtonIcon}>📦</Text>
                                    <Text style={styles.actionButtonText}>Submit to Warehouse</Text>
                                </TouchableOpacity>
                            </>
                        )}

                        {bottleData.status === 'AT_STORE' && (
                            <>
                                <Text style={styles.actionPrompt}>This bottle is at a store. Collect it:</Text>
                                <TouchableOpacity
                                    onPress={() => handleCollectFromStore(bottleData.qr_code)}
                                    style={[styles.actionButton, styles.collectButton]}
                                    disabled={isLoading}
                                >
                                    <Text style={styles.actionButtonIcon}>🎒</Text>
                                    <Text style={styles.actionButtonText}>Collect from Store</Text>
                                </TouchableOpacity>
                            </>
                        )}

                        {bottleData.status !== 'WITH_DELIVERY' && bottleData.status !== 'AT_STORE' && (
                            <Text style={styles.noActionText}>No action available for this bottle status.</Text>
                        )}

                        <TouchableOpacity
                            onPress={() => setBottleData(null)}
                            style={styles.resetButton}
                            disabled={isLoading}
                        >
                            <Text style={styles.resetButtonText}>Scan Another Bottle</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {showStoreSelection && (
                    <View style={styles.storeListContainer}>
                        <Text style={styles.storeListTitle}>Select a Store:</Text>
                        {assignedStores.length > 0 ? (
                            assignedStores.map((store) => (
                                <TouchableOpacity
                                    key={store.id}
                                    style={styles.storeListItem}
                                    onPress={() => handleAssignToStore(store.id)}
                                >
                                    <Text style={styles.storeListItemText}>{store.store_name}</Text>
                                </TouchableOpacity>
                            ))
                        ) : (
                            <Text style={styles.noStoresText}>No pending orders with an assigned store.</Text>
                        )}
                        <TouchableOpacity
                            onPress={() => setShowStoreSelection(false)}
                            style={styles.resetButton}
                        >
                            <Text style={styles.resetButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </ScrollView>
    );
};

// --- Complaints Screen ---
type ComplaintsScreenProps = {
    route: RouteProp<DeliveryPartnerTabParamList, 'Complaints'>;
};

const ComplaintsScreen: React.FC<ComplaintsScreenProps> = ({ route }) => {
    const { accessToken } = route.params;
    const isFocused = useIsFocused();
    const [isLoading, setIsLoading] = useState(true);
    const [myComplaints, setMyComplaints] = useState<MyComplaint[]>([]);
    const [isRaiseComplaintModalVisible, setIsRaiseComplaintModalVisible] = useState(false);
    const [complaintSubject, setComplaintSubject] = useState('');
    const [complaintDescription, setComplaintDescription] = useState('');
    const [availableStores, setAvailableStores] = useState<StoreDropdownItem[]>([]);
    const [selectedStore, setSelectedStore] = useState<StoreDropdownItem | null>(null);
    const [showStoreDropdown, setShowStoreDropdown] = useState(false);

    const fetchMyComplaints = async () => {
        setIsLoading(true);
        try {
            if (!accessToken) throw new Error('Access token is missing.');

            const response = await axios.get(`${API_BASE_URL}/complaints/complaints/me`, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            setMyComplaints(response.data);
        } catch (error) {
            console.error('Failed to fetch my complaints:', error);
            Alert.alert('Error', 'Failed to load your complaints.');
            setMyComplaints([]);
        } finally {
            setIsLoading(false);
        }
    };
    
    const fetchStores = async () => {
        try {
            if (!accessToken) return;
            
            const response = await axios.get(`${API_BASE_URL}/partners/partners/list`, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });

            const allStores: StoreDropdownItem[] = [];

            response.data.forEach((partner: PartnerAPIResponse) => {
                if (partner.stores && Array.isArray(partner.stores)) {
                    partner.stores.forEach((store: StoreAPIResponse) => {
                        allStores.push({
                            id: store.id,
                            store_name: store.store_name,
                            owner_id: partner.id,
                        });
                    });
                }
            });

            setAvailableStores(allStores);
        } catch (error) {
            console.error('Failed to fetch stores:', error);
            Alert.alert('Error', 'Failed to load store list.');
        }
    };

    useEffect(() => {
        if (isFocused && accessToken) {
            fetchMyComplaints();
            fetchStores();
        }
    }, [isFocused, accessToken]);

    const submitComplaint = async (raiseTo: 'superadmin' | 'store') => {
        if (!complaintSubject || !complaintDescription) {
            Alert.alert('Error', 'Please fill in all complaint details.');
            return;
        }

        let assignedToId;
        if (raiseTo === 'superadmin') {
            assignedToId = SUPERADMIN_ID;
        } else {
            if (!selectedStore || !selectedStore.owner_id) {
                Alert.alert('Error', 'Please select a store with an assigned partner.');
                return;
            }
            assignedToId = selectedStore.owner_id;
        }

        setIsLoading(true);
        try {
            if (!accessToken) throw new Error('Access token is missing.');

            const payload = {
                subject: complaintSubject,
                description: complaintDescription,
                assigned_to_role: raiseTo,
                assigned_to_id: assignedToId,
            };

            const response = await axios.post(
                `${API_BASE_URL}/complaints/complaints/submit`,
                payload,
                { headers: { Authorization: `Bearer ${accessToken}` } }
            );

            Alert.alert('Success', 'Complaint submitted successfully!');
            setIsRaiseComplaintModalVisible(false);
            setComplaintSubject('');
            setComplaintDescription('');
            setSelectedStore(null);
            fetchMyComplaints();
        } catch (error) {
            console.error('Complaint submission failed:', error);
            Alert.alert('Error', `Failed to submit complaint. ${axios.isAxiosError(error) ? error.response?.data?.detail : 'An unknown error occurred.'}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <ScrollView style={styles.scrollViewContent}>
                <View style={styles.complaintsContainer}>
                    <View style={styles.complaintsHeader}>
                        <Text style={styles.complaintsTitle}>My Complaints</Text>
                        <TouchableOpacity style={styles.raiseButton} onPress={() => setIsRaiseComplaintModalVisible(true)}>
                            <Text style={styles.raiseButtonIcon}>➕</Text>
                            <Text style={styles.raiseButtonText}>Raise Complaint</Text>
                        </TouchableOpacity>
                    </View>

                    {isLoading ? (
                        <ActivityIndicator size="large" color="#3b2f5b" style={{ marginTop: 20 }} />
                    ) : myComplaints.length > 0 ? (
                        myComplaints.map((complaint) => (
                            <View key={complaint.id} style={styles.complaintCard}>
                                <View style={styles.complaintHeader}>
                                    <Text style={styles.complaintSubject}>{complaint.subject}</Text>
                                    <Text style={[styles.complaintStatus, complaint.status === 'resolved' ? styles.statusResolved : styles.statusPending]}>
                                        {complaint.status}
                                    </Text>
                                </View>
                                <Text style={styles.complaintDescription}>{complaint.description}</Text>
                                <Text style={styles.complaintMeta}>Raised to: {complaint.assigned_to?.full_name}</Text>
                                <Text style={styles.complaintMeta}>Date: {new Date(complaint.created_at).toLocaleDateString()}</Text>
                                {complaint.solution && (
                                    <View style={styles.solutionContainer}>
                                        <Text style={styles.solutionTitle}>Solution:</Text>
                                        <Text style={styles.solutionText}>{complaint.solution}</Text>
                                    </View>
                                )}
                            </View>
                        ))
                    ) : (
                        <Text style={styles.noComplaintsText}>No complaints raised yet.</Text>
                    )}
                </View>
            </ScrollView>

            {/* Modal for raising a new complaint */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={isRaiseComplaintModalVisible}
                onRequestClose={() => setIsRaiseComplaintModalVisible(false)}
            >
                <View style={styles.modalCenteredView}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Raise a New Complaint</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Subject"
                            placeholderTextColor="#9ca3af"
                            value={complaintSubject}
                            onChangeText={setComplaintSubject}
                        />
                        <TextInput
                            style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
                            placeholder="Description"
                            placeholderTextColor="#9ca3af"
                            multiline
                            numberOfLines={4}
                            value={complaintDescription}
                            onChangeText={setComplaintDescription}
                        />

                        <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowStoreDropdown(!showStoreDropdown)}>
                            <Text style={styles.dropdownButtonText}>
                                {selectedStore ? selectedStore.store_name : 'Select Store (Optional)'}
                            </Text>
                            <Text style={styles.dropdownButtonIcon}>{showStoreDropdown ? '🔼' : '🔽'}</Text>
                        </TouchableOpacity>

                        {showStoreDropdown && (
                            <View style={styles.dropdownList}>
                                <ScrollView style={{ maxHeight: 150 }}>
                                    <TouchableOpacity style={styles.dropdownItem} onPress={() => { setSelectedStore(null); setShowStoreDropdown(false); }}>
                                        <Text style={styles.dropdownItemText}>- None -</Text>
                                    </TouchableOpacity>
                                    {availableStores.map(store => (
                                        <TouchableOpacity
                                            key={store.id}
                                            style={styles.dropdownItem}
                                            onPress={() => {
                                                setSelectedStore(store);
                                                setShowStoreDropdown(false);
                                            }}
                                        >
                                            <Text style={styles.dropdownItemText}>{store.store_name}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>
                        )}

                        <View style={styles.modalActionButtons}>
                            <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => setIsRaiseComplaintModalVisible(false)}>
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.modalButton, styles.modalButtonSuperAdmin]} onPress={() => submitComplaint('superadmin')}>
                                <Text style={styles.modalButtonText}>Raise to Admin</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.modalButton, styles.modalButtonStore]} onPress={() => submitComplaint('store')}>
                                <Text style={styles.modalButtonText}>Raise to Store</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

// --- Main Dashboard ---
const DeliveryPartnerDashboard: React.FC = () => {
    const [partner, setPartner] = useState<Partner>({ id: '', name: 'Loading...', vehicle: '', status: '' });
    const [accessToken, setAccessToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchAuthData = async () => {
            try {
                const token = await AsyncStorage.getItem('deliveryPartnerToken');
                if (token) {
                    setAccessToken(token);
                } else {
                    console.log('Dashboard: No token found. Please login again.');
                }
            } catch (e) {
                console.error('Dashboard: Failed to fetch auth data', e);
            } finally {
                setIsLoading(false);
            }
        };
        fetchAuthData();
    }, []);

    if (isLoading || !accessToken) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3b2f5b" />
                <Text style={styles.loadingText}>Connecting to server...</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar barStyle="light-content" backgroundColor="#3b2f5b" />
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.appTitle}>AquaTrack</Text>
                    <View style={styles.headerProfile}>
                        <View style={{ alignItems: 'center' }}>
                            {/* Removed the 'Loading...' text from here */}
                            <Text style={styles.headerTitle}>{partner.name}</Text>
                            <Text style={styles.headerSubtitle}>{partner.status} | {partner.vehicle}</Text>
                        </View>
                        <TouchableOpacity style={styles.profileIcon}>
                            <Text style={styles.profileIconEmoji}>👤</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <Tab.Navigator
                    screenOptions={{
                        headerShown: false,
                        tabBarActiveTintColor: '#fff',
                        tabBarInactiveTintColor: '#d1d5db',
                        tabBarStyle: {
                            backgroundColor: '#3b2f5b',
                            borderTopWidth: 0,
                            elevation: 10,
                            height: 60,
                            paddingBottom: 5,
                        },
                        tabBarLabelStyle: { fontSize: 10 },
                    }}
                >
                    <Tab.Screen
                        name="Dashboard"
                        component={DashboardScreen}
                        options={{
                            tabBarIcon: ({ color, size, focused }) => (
                                <Text style={{ color, fontSize: size }}>{focused ? '🏠' : '🏡'}</Text>
                            ),
                        }}
                    />
                    <Tab.Screen
                        name="Pending"
                        component={PendingOrdersScreen}
                        initialParams={{ accessToken }}
                        options={{
                            tabBarIcon: ({ color, size, focused }) => (
                                <Text style={{ color, fontSize: size }}>{focused ? '⌛' : '⏳'}</Text>
                            ),
                        }}
                    />
                    <Tab.Screen
                        name="Delivered"
                        component={DeliveredOrdersScreen}
                        initialParams={{ accessToken }}
                        options={{
                            tabBarIcon: ({ color, size, focused }) => (
                                <Text style={{ color, fontSize: size }}>{focused ? '📦' : '📦'}</Text>
                            ),
                        }}
                    />
                    <Tab.Screen
                        name="Scan"
                        component={QRScanScreen}
                        initialParams={{ accessToken }}
                        options={{
                            tabBarIcon: ({ color, size, focused }) => (
                                <Text style={{ color, fontSize: size }}>{focused ? '🔎' : '🔍'}</Text>
                            ),
                        }}
                    />
                    <Tab.Screen
                        name="Complaints"
                        component={ComplaintsScreen}
                        initialParams={{ accessToken }}
                        options={{
                            tabBarIcon: ({ color, size, focused }) => (
                                <Text style={{ color, fontSize: size }}>{focused ? '🚨' : '🔔'}</Text>
                            ),
                        }}
                    />
                </Tab.Navigator>
            </View>
        </SafeAreaView>
    );
};


const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#f8f8f8',
    },
    container: {
        flex: 1,
    },
    scrollViewContent: {
        flexGrow: 1,
        paddingTop: 16,
        paddingHorizontal: 16,
    },
    header: {
        alignItems: 'center',
        padding: 24,
        backgroundColor: '#3b2f5b',
        borderRadius: 24,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
        elevation: 8,
    },
    appTitle: {
        fontSize: 28,
        color: '#fff',
        letterSpacing: 2,
        marginBottom: 8,
    },
    headerProfile: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        paddingHorizontal: 16,
    },
    profileIcon: {
        position: 'absolute',
        right: 16,
        justifyContent: 'center',
        alignItems: 'center',
        width: 40,
        height: 40,
    },
    profileIconEmoji: {
        fontSize: 30,
        color: '#fff'
    },
    headerTitle: {
        fontSize: 24,
        color: '#fff',
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#d1d5db',
        marginTop: 4,
    },
    dashboardContainer: {
        padding: 16,
    },
    dashboardTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#1f2937',
        marginBottom: 24,
        textAlign: 'center',
    },
    kpiGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    kpiCard: {
        width: '48%',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        alignItems: 'flex-start',
        borderLeftWidth: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    kpiIcon: {
        marginBottom: 8,
        fontSize: 28,
    },
    kpiValue: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#1f2937',
    },
    kpiLabel: {
        fontSize: 14,
        color: '#6b7280',
        marginTop: 4,
    },
    dataSection: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 24,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    dataSectionTitle: {
        fontSize: 16,
        color: '#3b2f5b',
        marginBottom: 12,
    },
    dataItem: {
        fontSize: 14,
        color: '#4b5563',
        marginBottom: 4,
    },
    section: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 24,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    orderCardPending: {
        backgroundColor: '#fffbe6',
        borderRadius: 12,
        padding: 16,
        borderLeftWidth: 4,
        borderLeftColor: '#f59e0b',
        marginBottom: 12,
    },
    orderCardDelivered: {
        backgroundColor: '#f0fdf4',
        borderRadius: 12,
        padding: 16,
        borderLeftWidth: 4,
        borderLeftColor: '#22c55e',
        marginBottom: 12,
    },
    orderCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    orderId: {
        fontSize: 16,
        color: '#1f2937',
    },
    orderText: {
        fontSize: 14,
        color: '#4b5563',
        marginBottom: 4,
    },
    deliveredButton: {
        backgroundColor: '#f59e0b',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
    },
    deliveredButtonText: {
        color: '#fff',
        fontSize: 12,
    },
    buttonContainer: {
        flexDirection: 'row',
        marginTop: 10,
        justifyContent: 'flex-end',
    },
    callButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#10b981',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        marginLeft: 10,
    },
    callButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
        marginLeft: 5,
    },
    callButtonIcon: {
        fontSize: 18,
        marginRight: 5,
        color: '#fff',
    },
    noOrdersText: {
        textAlign: 'center',
        color: '#6b7280',
        fontSize: 16,
        paddingVertical: 16,
    },
    qrScanView: {
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    qrScanTitle: {
        fontSize: 20,
        color: '#3b2f5b',
        marginBottom: 16,
    },
    scanButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#3b2f5b',
        paddingVertical: 14,
        paddingHorizontal: 24,
        borderRadius: 25,
        marginTop: 8,
        width: '100%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 2.62,
        elevation: 4,
    },
    scanButtonText: {
        color: '#fff',
        fontSize: 16,
        marginLeft: 10,
    },
    scanButtonIcon: {
        fontSize: 20,
        color: '#fff',
    },
    scanStatusText: {
        marginTop: 12,
        textAlign: 'center',
        fontSize: 14,
        fontWeight: 'bold',
        color: '#3b2f5b',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: '#6b7280',
    },
    actionButtonsContainer: {
        marginTop: 20,
        width: '100%',
        alignItems: 'center',
    },
    actionPrompt: {
        fontSize: 16,
        marginBottom: 10,
        color: '#3b2f5b',
        textAlign: 'center',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        padding: 15,
        borderRadius: 25,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 2.62,
        elevation: 4,
    },
    actionButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 10,
    },
    actionButtonIcon: {
        fontSize: 18,
        color: '#fff',
        marginRight: 5,
    },
    assignButton: {
        backgroundColor: '#3b82f6',
    },
    warehouseButton: {
        backgroundColor: '#ef4444',
    },
    collectButton: {
        backgroundColor: '#22c55e',
    },
    noActionText: {
        marginTop: 10,
        color: '#6b7280',
        fontStyle: 'italic',
    },
    resetButton: {
        marginTop: 15,
        padding: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#3b2f5b',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    resetButtonText: {
        color: '#3b2f5b',
        fontSize: 14,
    },
    storeListContainer: {
        width: '100%',
        marginTop: 20,
        backgroundColor: '#f9fafb',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#e5e7eb',
    },
    storeListTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#3b2f5b',
        marginBottom: 10,
        textAlign: 'center',
    },
    storeListItem: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 1,
        elevation: 2,
    },
    storeListItemText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1f2937',
    },
    storeListItemAddress: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 4,
    },
    noStoresText: {
        textAlign: 'center',
        color: '#9ca3af',
        marginTop: 10,
    },
    assignedBottlesContainer: {
        width: '100%',
        marginTop: 20,
        padding: 16,
        borderRadius: 12,
        backgroundColor: '#f0fdf4',
        borderWidth: 1,
        borderColor: '#22c55e',
    },
    listHeader: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#22c55e',
        marginBottom: 10,
    },
    assignedBottleItem: {
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 8,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#e5e7eb',
    },
    bottleQrText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#1f2937',
    },
    bottleStatusText: {
        fontSize: 12,
        color: '#4b5563',
        marginTop: 4,
    },
    noBottlesText: {
        textAlign: 'center',
        fontSize: 16,
        color: '#6b7280',
        fontStyle: 'italic',
        marginTop: 20,
    },
    complaintsContainer: {
        padding: 16,
    },
    complaintsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    complaintsTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#3b2f5b',
    },
    raiseButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#3b82f6',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    },
    raiseButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        marginLeft: 5,
    },
    raiseButtonIcon: {
        fontSize: 18,
        color: '#fff',
        marginRight: 5
    },
    complaintCard: {
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        elevation: 3,
    },
    complaintHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    complaintSubject: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1f2937',
        flexShrink: 1,
    },
    complaintStatus: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 12,
        fontSize: 12,
        fontWeight: 'bold',
        color: '#fff',
        marginLeft: 10,
    },
    statusResolved: {
        backgroundColor: '#22c55e',
    },
    statusPending: {
        backgroundColor: '#f59e0b',
    },
    complaintDescription: {
        fontSize: 14,
        color: '#4b5563',
        marginBottom: 8,
    },
    complaintMeta: {
        fontSize: 12,
        color: '#6b7280',
    },
    solutionContainer: {
        marginTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
        paddingTop: 10,
    },
    solutionTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#1f2937',
        marginBottom: 4,
    },
    solutionText: {
        fontSize: 14,
        color: '#4b5563',
    },
    noComplaintsText: {
        textAlign: 'center',
        fontSize: 16,
        color: '#6b7280',
        fontStyle: 'italic',
        marginTop: 20,
    },
    modalCenteredView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContent: {
        width: '90%',
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 25,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 15,
        textAlign: 'center',
        color: '#3b2f5b',
    },
    input: {
        width: '100%',
        backgroundColor: '#f9fafb',
        padding: 15,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        marginBottom: 10,
        color: '#1f2937',
    },
    dropdownButton: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        backgroundColor: '#f9fafb',
        padding: 15,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        marginBottom: 10,
    },
    dropdownButtonText: {
        color: '#6b7280',
        fontSize: 16,
    },
    dropdownButtonIcon: {
        fontSize: 16,
        color: '#6b7280',
    },
    dropdownList: {
        position: 'absolute',
        top: 200,
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 5,
        zIndex: 10,
    },
    dropdownItem: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
    },
    dropdownItemText: {
        fontSize: 16,
        color: '#1f2937',
    },
    modalActionButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginTop: 20,
    },
    modalButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 20,
        alignItems: 'center',
        marginHorizontal: 5,
    },
    modalButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
    },
    modalButtonCancel: {
        backgroundColor: '#ef4444',
    },
    modalButtonSuperAdmin: {
        backgroundColor: '#3b2f5b',
    },
    modalButtonStore: {
        backgroundColor: '#10b981',
    },
});

export default DeliveryPartnerDashboard;