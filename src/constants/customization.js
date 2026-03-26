/**
 * Централизованные данные для кастомизации игроков.
 * Единый источник истины для рамок, аксессуаров и фонов карточек.
 */

// Рамки для аватаров
export const FRAMES = {
    none: {
        label: "frameNone",
        style: {},
        free: true,
    },
    gold: {
        label: "frameGold",
        shopIcon: "star",
        style: { borderColor: "#fbbf24", boxShadow: "0 0 6px #fbbf24aa" },
        price: 50,
    },
    silver: {
        label: "frameSilver",
        shopIcon: "star_half",
        style: { borderColor: "#94a3b8", boxShadow: "0 0 6px #94a3b8aa" },
        price: 30,
    },
    fire: {
        label: "frameFire",
        shopIcon: "local_fire_department",
        style: { borderColor: "#ef4444", boxShadow: "0 0 8px #ef444499" },
        price: 80,
    },
    ice: {
        label: "frameIce",
        shopIcon: "ac_unit",
        style: { borderColor: "#38bdf8", boxShadow: "0 0 8px #38bdf899" },
        price: 60,
    },
}

// Аксессуары для аватаров
export const ACCESSORIES = {
    none: {
        label: "accNone",
        icon: null,
        free: true,
    },
    crown: {
        label: "accCrown",
        icon: "crown",
        shopIcon: "crown",
        price: 100,
    },
    glasses: {
        label: "accGlasses",
        icon: "eyeglasses",
        shopIcon: "eyeglasses",
        price: 40,
    },
    hat: {
        label: "accHat",
        icon: "chef_hat",
        shopIcon: "chef_hat",
        price: 50,
    },
    headphones: {
        label: "accHeadphones",
        icon: "headphones",
        shopIcon: "headphones",
        price: 60,
    },
    star: {
        label: "accStar",
        icon: "star",
        shopIcon: "star",
        price: 70,
    },
}

// Фоны карточек игроков
export const CARD_BACKGROUNDS = {
    "": {
        label: "bgNone",
        free: true,
    },
    stripes: {
        label: "bgStripes",
        shopIcon: "view_day",
        price: 20,
    },
    dots: {
        label: "bgDots",
        shopIcon: "grain",
        price: 20,
    },
    gradient: {
        label: "bgGradient",
        shopIcon: "gradient",
        price: 30,
    },
}
