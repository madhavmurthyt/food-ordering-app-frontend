const brand = {
    appName: "Food Ordering App",
    tagline: "Discover the best food in your city",
    googleClientId: process.env.REACT_APP_GOOGLE_CLIENT_ID || "600020608335-5q1g884j05n17dlo95u4jlej8ktmm6mb.apps.googleusercontent.com",
    facebookAppId: process.env.REACT_APP_FACEBOOK_APP_ID || "",
    appleClientId: process.env.REACT_APP_APPLE_CLIENT_ID || "",
    colors: {
        primary: "#E23744",
        primaryLight: "#FF6B6B",
        primaryDark: "#C62828",
        secondary: "#FF9800",
        secondaryLight: "#FFB74D",
        secondaryDark: "#F57C00",
    },
};

export default brand;
