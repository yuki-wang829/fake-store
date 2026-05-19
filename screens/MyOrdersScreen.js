import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

const BASE_URL = 'http://127.0.0.1:3000';

export default function MyOrdersScreen({ token, isLoggedIn, setNewOrdersCount }) {
  const [orders, setOrders] = useState([]);
  const [expandedSections, setExpandedSections] = useState({
    new: true,
    paid: false,
    delivered: false,
  });
  const [expandedOrders, setExpandedOrders] = useState({});

  const enrichOrderItems = async (rawItems) => {
    const parsedItems = JSON.parse(rawItems);

    const itemsWithDetails = await Promise.all(
      parsedItems.map(async (item) => {
        try {
          const res = await fetch(`https://fakestoreapi.com/products/${item.prodID}`);
          const product = await res.json();

          return {
            ...item,
            title: product.title,
            image: product.image,
          };
        } catch (error) {
          return {
            ...item,
            title: `Product ${item.prodID}`,
            image: '',
          };
        }
      })
    );

    return itemsWithDetails;
  };

  const fetchOrders = async () => {
    if (!token || !isLoggedIn) return;

    try {
      const response = await fetch(`${BASE_URL}/orders/all`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.status === 'OK' && Array.isArray(data.orders)) {
        const enrichedOrders = await Promise.all(
          data.orders.map(async (order) => ({
            ...order,
            parsedItems: await enrichOrderItems(order.order_items),
          }))
        );

        setOrders(enrichedOrders);

        const newCount = enrichedOrders.filter((o) => o.is_paid === 0).length;
        setNewOrdersCount(newCount);
      }
    } catch (error) {
      console.log('Fetch orders failed:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (isLoggedIn) {
        fetchOrders();
      }
    }, [isLoggedIn, token])
  );

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const toggleOrder = (orderId) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  const handleUpdateOrder = async (orderID, updateData, successMessage) => {
    try {
      const response = await fetch(`${BASE_URL}/orders/updateorder`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderID,
          ...updateData,
        }),
      });

      const data = await response.json();

      if (data.status !== 'OK') {
        Alert.alert('Update Failed', data.message || 'Unknown error');
        return;
      }

      Alert.alert('Success', successMessage);
      await fetchOrders();
    } catch (error) {
      Alert.alert('Network Error', 'Could not connect to the local server.');
    }
  };

  const groupedOrders = {
    new: orders.filter((o) => o.is_paid === 0),
    paid: orders.filter((o) => o.is_paid === 1 && o.is_delivered === 0),
    delivered: orders.filter((o) => o.is_delivered === 1),
  };

  const renderOrderCard = (order) => {
    const isExpanded = expandedOrders[order.id];

    return (
      <View key={order.id} style={styles.orderCard}>
        <TouchableOpacity
          style={styles.orderSummaryRow}
          onPress={() => toggleOrder(order.id)}
        >
          <View style={styles.orderSummaryTextBox}>
            <Text style={styles.summaryLine}>Order ID: {order.id}</Text>
            <Text style={styles.summaryLine}>Items: {order.item_numbers}</Text>
            <Text style={styles.summaryLine}>Total: ${order.total_price}</Text>
          </View>

          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color="#333"
          />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.detailsBox}>
            {order.parsedItems.map((item, index) => (
              <View key={index} style={styles.itemRow}>
                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.itemImage} />
                ) : (
                  <View style={styles.itemImagePlaceholder} />
                )}

                <View style={styles.itemInfo}>
                  <Text numberOfLines={2} style={styles.itemTitle}>
                    {item.title}
                  </Text>
                  <Text style={styles.itemText}>Quantity: {item.quantity}</Text>
                  <Text style={styles.itemText}>Price: ${item.price}</Text>
                </View>
              </View>
            ))}

            {order.is_paid === 0 && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() =>
                  handleUpdateOrder(
                    order.id,
                    { isPaid: 1, isDelivered: 0 },
                    'Order paid successfully'
                  )
                }
              >
                <Text style={styles.actionButtonText}>Pay</Text>
              </TouchableOpacity>
            )}

            {order.is_paid === 1 && order.is_delivered === 0 && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() =>
                  handleUpdateOrder(
                    order.id,
                    { isPaid: 1, isDelivered: 1 },
                    'Order received successfully'
                  )
                }
              >
                <Text style={styles.actionButtonText}>Receive</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  };

  const renderSection = (title, sectionKey, sectionOrders) => {
    const isExpanded = expandedSections[sectionKey];

    return (
      <View style={styles.sectionContainer}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection(sectionKey)}
        >
          <Text style={styles.sectionHeaderText}>
            {title}: {sectionOrders.length}
          </Text>

          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color="#fff"
          />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.sectionBody}>
            {sectionOrders.length > 0 ? (
              sectionOrders.map(renderOrderCard)
            ) : (
              <Text style={styles.emptyText}>No orders</Text>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>My Orders</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {renderSection('New Orders', 'new', groupedOrders.new)}
        {renderSection('Paid Orders', 'paid', groupedOrders.paid)}
        {renderSection('Delivered Orders', 'delivered', groupedOrders.delivered)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eaeaea',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    backgroundColor: '#4aa3d8',
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
  },
  headerText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  sectionContainer: {
    marginBottom: 10,
  },
  sectionHeader: {
    backgroundColor: '#33b5e5',
    borderWidth: 1,
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionHeaderText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  sectionBody: {
    marginTop: 6,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderRadius: 4,
    padding: 8,
    marginBottom: 8,
  },
  orderSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderSummaryTextBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
    gap: 12,
  },
  summaryLine: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 10,
  },
  detailsBox: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    paddingTop: 10,
  },
  itemRow: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    borderRadius: 6,
    padding: 8,
    marginBottom: 8,
  },
  itemImage: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
    marginRight: 10,
  },
  itemImagePlaceholder: {
    width: 50,
    height: 50,
    backgroundColor: '#ddd',
    borderRadius: 4,
    marginRight: 10,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  itemText: {
    fontSize: 12,
    marginBottom: 2,
  },
  actionButton: {
    backgroundColor: '#2f86d9',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 6,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 12,
    color: '#666',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
});