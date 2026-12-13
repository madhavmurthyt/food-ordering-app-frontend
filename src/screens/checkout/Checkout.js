import React from "react";
import Box from "@mui/material/Box";
import Stepper from "@mui/material/Stepper";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import StepContent from "@mui/material/StepContent";
import Button from "@mui/material/Button";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Typography from "@mui/material/Typography";
import { Navigate } from "react-router-dom";
import withRouter from "../../common/utils/withRouter";
import AddressesGrid from "../../common/checkout/AddressesGrid";
import PaymentOptions from "../../common/checkout/PaymentOptions";
import SaveAddressForm from "../../common/checkout/SaveAddressForm";
import GuestCheckoutForm from "../../common/checkout/GuestCheckoutForm";
import OrderSummaryCard from "../../common/checkout/OrderSummaryCard";
import Notification from "../../common/notification/Notification";
import { GetEndpointURI, GetHttpHeaders, CallApi } from "../../common/utils/ApiHelper";
import Config from "../../common/utils/Config";
import Header from "../../common/header/Header";
import Footer from "../../common/footer/Footer";

class Checkout extends React.Component {
    constructor(props) {
        super(props);
        this.isGuest = !window.sessionStorage.getItem("access-token");
        this.state = {
            activeStep: 0,
            activeTab: 0,
            addresses: null,
            states: null,
            paymentMethods: null,
            messageText: null,
            notificationOpen: false,
            addressIndex: -1,
            order: null,
            restaurantName: null,
            orderItems: null,
            netAmount: 0,
            couponName: null,
            discountPercent: 0,
            discountAmount: 0,
            guestInfo: null,
        };
        this.handleOrderConfirmation = this.handleOrderConfirmation.bind(this);
        this.placeOrder = this.placeOrder.bind(this);
        this.closeNotification = this.closeNotification.bind(this);
        this.setAddressId = this.setAddressId.bind(this);
        this.setPaymentMethodId = this.setPaymentMethodId.bind(this);
        this.setPaymentMethods = this.setPaymentMethods.bind(this);
        this.setStates = this.setStates.bind(this);
        this.setAddresses = this.setAddresses.bind(this);
        this.saveAddress = this.saveAddress.bind(this);
        this.handleApplyCoupon = this.handleApplyCoupon.bind(this);
        this.handleRemoveCoupon = this.handleRemoveCoupon.bind(this);
        this.msgSaveOrderNotOK = "Unable to place your order! Please try again!";
        this.msgRestaurantClosed = "This restaurant is currently closed. Please try again during operating hours.";
        this.msgOrderIncomplete = "Please select delivery address & payment method before placing an order!";
        this.msgSaveOrderOK = "Order placed successfully! Your order ID is $orderId.";
        this.msgSaveAddressNotOK = "Unable to save address! Please try again!";
        this.msgSaveAddressOK = "Address saved successfully!";
        this.msgAddressNotSelected = "Please select an address for delivery!";
        this.msgPaymentNotSelected = "Please select a payment method!";
    }

    getSteps = () => ["Delivery", "Payment"];

    handleNext = () => {
        if (this.state.activeStep === 0 && !this.isGuest && !this.state.order.address_id) {
            this.showNotification(this.msgAddressNotSelected);
        } else if (this.state.activeStep === 1 && !this.state.order.payment_id) {
            this.showNotification(this.msgPaymentNotSelected);
        } else {
            this.setState({ activeStep: this.state.activeStep + 1 });
        }
    };

    handleBack = () => this.setState({ activeStep: this.state.activeStep - 1 });
    handleReset = () => this.setState({ activeStep: 0 });
    handleSwitch = (e, v) => this.setState({ activeTab: v });

    handleSaveAddress = (result) => {
        if (result) {
            this.setState({ activeTab: 0 });
            this.showNotification(this.msgSaveAddressOK);
            this.getAddresses();
        } else {
            this.showNotification(this.msgSaveAddressNotOK);
        }
    };

    handleOrderConfirmation = (result, response) => {
        if (result) {
            this.showNotification(this.msgSaveOrderOK.replace("$orderId", response.id));
            setTimeout(() => {
                this.props.navigate("/order/" + response.id + "/track");
            }, 2000);
        } else {
            this.showNotification(this.msgSaveOrderNotOK);
        }
    };

    handleApplyCoupon = (name, percent) => {
        const discountAmount = (this.state.netAmount * percent) / 100;
        this.setState({ couponName: name, discountPercent: percent, discountAmount: discountAmount });
    };

    handleRemoveCoupon = () => {
        this.setState({ couponName: null, discountPercent: 0, discountAmount: 0 });
    };

    showNotification = (message) => this.setState({ messageText: message, notificationOpen: true });
    closeNotification = () => this.setState({ messageText: null, notificationOpen: false });

    setAddressId = (id) => {
        let order = JSON.parse(JSON.stringify(this.state.order));
        order.address_id = id;
        this.setState({
            addressIndex: this.state.addresses.findIndex((address) => address.id === id),
            order: order,
        });
    };

    setPaymentMethodId = (id) => {
        let order = JSON.parse(JSON.stringify(this.state.order));
        order.payment_id = id;
        this.setState({ order: order });
    };

    setAddresses = (result, response) => {
        this.setState({ addresses: result ? response.addresses : null });
    };

    getAddresses = () =>
        CallApi(
            GetEndpointURI("Get Addresses"),
            GetHttpHeaders("GET", "Bearer " + window.sessionStorage.getItem("access-token")),
            this.setAddresses
        );

    setStates = (result, response) => {
        this.setState({ states: result ? response.states : null });
    };

    getStates = () => CallApi(GetEndpointURI("Get States"), GetHttpHeaders("GET"), this.setStates);

    setPaymentMethods = (result, response) => {
        this.setState({ paymentMethods: result ? response.paymentMethods : null });
    };

    getPaymentOptions = () =>
        CallApi(GetEndpointURI("Get Payment Modes"), GetHttpHeaders("GET"), this.setPaymentMethods);

    saveAddress = (address, callback) =>
        CallApi(
            GetEndpointURI("Save Address"),
            GetHttpHeaders(
                "POST",
                "Bearer " + window.sessionStorage.getItem("access-token"),
                JSON.stringify(address)
            ),
            callback,
            this.handleSaveAddress
        );

    placeOrder = () => {
        if (this.state.activeStep === 2) {
            if (this.isGuest) {
                this.placeGuestOrder();
            } else {
                const orderPayload = { ...this.state.order };
                if (this.state.discountAmount > 0) {
                    orderPayload.discount = this.state.discountAmount;
                    orderPayload.coupon_name = this.state.couponName;
                    orderPayload.bill = this.state.netAmount - this.state.discountAmount;
                }
                const uri = GetEndpointURI("Save Order");
                fetch(uri, {
                    method: "POST",
                    headers: {
                        Accept: "application/json",
                        "Content-Type": "application/json",
                        authorization: "Bearer " + window.sessionStorage.getItem("access-token"),
                    },
                    body: JSON.stringify(orderPayload),
                })
                    .then((r) => {
                        if (!r.ok) return r.json().then((err) => { throw err; });
                        return r.json();
                    })
                    .then((data) => this.handleOrderConfirmation(true, data))
                    .catch((err) => {
                        if (err && err.code === "RHR-002") {
                            this.showNotification(this.msgRestaurantClosed);
                        } else {
                            this.handleOrderConfirmation(false, null);
                        }
                    });
            }
        } else {
            this.showNotification(this.msgOrderIncomplete);
        }
    };

    placeGuestOrder = () => {
        const gi = this.state.guestInfo;
        const bill = this.state.discountAmount > 0
            ? this.state.netAmount - this.state.discountAmount
            : this.state.netAmount;
        const payload = {
            guest_name: gi.guest_name,
            guest_email: gi.guest_email,
            guest_phone: gi.guest_phone,
            restaurant_id: this.state.order.restaurant_id,
            bill: bill,
            discount: this.state.discountAmount || 0,
            payment_id: this.state.order.payment_id,
            address: gi.address,
            item_quantities: this.state.order.item_quantities,
        };
        if (this.state.couponName) {
            payload.coupon_name = this.state.couponName;
        }
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Guest Order").uri;
        fetch(uri, {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        })
            .then((r) => {
                if (!r.ok) return r.json().then((err) => { throw err; });
                return r.json();
            })
            .then((data) => this.handleOrderConfirmation(true, data))
            .catch((err) => {
                if (err && err.code === "RHR-002") {
                    this.showNotification(this.msgRestaurantClosed);
                } else {
                    this.handleOrderConfirmation(false, null);
                }
            });
    };

    handleGuestFormSubmit = (guestInfo) => {
        this.setState({ guestInfo }, () => {
            this.setState({ activeStep: 1 });
        });
    };

    getStepContent = (step) => {
        switch (step) {
            case 0:
                if (this.isGuest) {
                    return (
                        <GuestCheckoutForm
                            states={this.state.states}
                            onSubmit={this.handleGuestFormSubmit}
                        />
                    );
                }
                return (
                    <Box>
                        <Tabs
                            value={this.state.activeTab}
                            onChange={this.handleSwitch}
                            textColor="primary"
                            indicatorColor="primary"
                            sx={{ mb: 2 }}
                        >
                            <Tab label="Existing Addresses" sx={{ textTransform: "none" }} />
                            <Tab label="New Address" sx={{ textTransform: "none" }} />
                        </Tabs>
                        <Box sx={{ display: this.state.activeTab === 0 ? "block" : "none" }}>
                            <AddressesGrid
                                addresses={this.state.addresses}
                                cols={3}
                                setAddressId={this.setAddressId}
                                selectedIndex={this.state.addressIndex}
                            />
                        </Box>
                        <Box sx={{ display: this.state.activeTab === 1 ? "block" : "none" }}>
                            <SaveAddressForm
                                states={this.state.states}
                                handleSaveAddressOK={this.saveAddress}
                            />
                        </Box>
                    </Box>
                );
            case 1:
                return (
                    <PaymentOptions
                        paymentModes={this.state.paymentMethods}
                        setPaymentModeId={this.setPaymentMethodId}
                        selectedPaymentMode={!this.state.order ? null : this.state.order.payment_id}
                    />
                );
            default:
                return "Unknown step";
        }
    };

    createOrder = () => {
        let newOrder = {
            address_id: null,
            bill: this.props.location.state.totalAmount,
            item_quantities: [],
            payment_id: null,
            restaurant_id: this.props.location.state.restaurant.id,
        };
        this.props.location.state.orderItems &&
            this.props.location.state.orderItems.length > 0 &&
            this.props.location.state.orderItems.map((orderItem) =>
                newOrder.item_quantities.push({
                    item_id: orderItem.id,
                    quantity: orderItem.quantity,
                    price: orderItem.price,
                })
            );
        this.setState({
            order: newOrder,
            restaurantName: this.props.location.state.restaurant.restaurant_name,
            netAmount: this.props.location.state.totalAmount,
            orderItems: JSON.parse(JSON.stringify(this.props.location.state.orderItems)),
        });
    };

    componentDidMount() {
        if (
            this.props.location.state &&
            this.props.location.state.restaurant &&
            this.props.location.state.totalAmount &&
            this.props.location.state.orderItems
        ) {
            this.createOrder();
            if (!this.isGuest) {
                this.getAddresses();
            }
            this.getStates();
            this.getPaymentOptions();
        }
    }

    render() {
        if (
            this.props.location.state &&
            this.props.location.state.restaurant &&
            this.props.location.state.totalAmount &&
            this.props.location.state.orderItems
        ) {
            return (
                <Box sx={{ bgcolor: "background.default", minHeight: "100vh" }}>
                    <Header showSearch={false} />
                    <Box
                        sx={{
                            display: "flex",
                            flexDirection: { xs: "column", md: "row" },
                            px: { xs: 2, md: 4 },
                            py: 3,
                            gap: 3,
                        }}
                    >
                        <Box sx={{ flex: { md: 7 } }}>
                            <Stepper
                                activeStep={this.state.activeStep}
                                orientation="vertical"
                                sx={{ p: 0 }}
                            >
                                {this.getSteps().map((label, index) => (
                                    <Step key={label}>
                                        <StepLabel>{label}</StepLabel>
                                        <StepContent>
                                            {this.getStepContent(index)}
                                            {!(this.isGuest && index === 0) && (
                                                <Box sx={{ mt: 2, display: "flex", gap: 1 }}>
                                                    <Button
                                                        disabled={this.state.activeStep === 0}
                                                        onClick={this.handleBack}
                                                    >
                                                        Back
                                                    </Button>
                                                    <Button
                                                        variant="contained"
                                                        color="primary"
                                                        onClick={this.handleNext}
                                                    >
                                                        {this.state.activeStep === this.getSteps().length - 1
                                                            ? "Finish"
                                                            : "Next"}
                                                    </Button>
                                                </Box>
                                            )}
                                        </StepContent>
                                    </Step>
                                ))}
                            </Stepper>
                            {this.state.activeStep === this.getSteps().length && (
                                <Box sx={{ p: 2 }}>
                                    <Typography variant="body1">
                                        View the summary and place your order now!
                                    </Typography>
                                    <Button onClick={this.handleReset} sx={{ mt: 1 }}>
                                        Change
                                    </Button>
                                </Box>
                            )}
                        </Box>
                        <Box sx={{ flex: { md: 3 } }}>
                            <OrderSummaryCard
                                restaurantName={this.state.restaurantName}
                                netAmount={this.state.netAmount}
                                orderItems={this.state.orderItems}
                                order={this.state.order}
                                handlePlaceOrder={this.placeOrder}
                                discount={this.state.discountAmount}
                                couponName={this.state.couponName}
                                onApplyCoupon={this.handleApplyCoupon}
                                onRemoveCoupon={this.handleRemoveCoupon}
                            />
                        </Box>
                    </Box>
                    <Notification
                        messageText={this.state.messageText}
                        open={this.state.notificationOpen}
                        onClose={this.closeNotification}
                    />
                    <Footer />
                </Box>
            );
        } else {
            return <Navigate to="/" replace />;
        }
    }
}

export default withRouter(Checkout);
