/**
 * kites_catalog.js
 * Complete 50-kite catalog from patang design/Kite_Asset_Index.csv
 */

export const KITES_CATALOG = [
    { id: 1, name: 'Basant Sunrise', rarity: 'Common', shape: 'Patang', path: './assets/kites/Common/01_Basant_Sunrise_Patang.png' },
    { id: 2, name: 'Ocean Rally', rarity: 'Common', shape: 'Rokkaku', path: './assets/kites/Common/02_Ocean_Rally_Rokkaku.png' },
    { id: 3, name: 'Mint Flash', rarity: 'Common', shape: 'Shield', path: './assets/kites/Common/03_Mint_Flash_Shield.png' },
    { id: 4, name: 'Rose Carnival', rarity: 'Common', shape: 'Delta', path: './assets/kites/Common/04_Rose_Carnival_Delta.png' },
    { id: 5, name: 'Mango Rush', rarity: 'Common', shape: 'Tukkal', path: './assets/kites/Common/05_Mango_Rush_Tukkal.png' },
    { id: 6, name: 'Turbo Lime', rarity: 'Common', shape: 'Patang', path: './assets/kites/Common/06_Turbo_Lime_Patang.png' },
    { id: 7, name: 'Crimson Racer', rarity: 'Common', shape: 'Rokkaku', path: './assets/kites/Common/07_Crimson_Racer_Rokkaku.png' },
    { id: 8, name: 'Sky Dash', rarity: 'Common', shape: 'Shield', path: './assets/kites/Common/08_Sky_Dash_Shield.png' },
    { id: 9, name: 'Tangerine Track', rarity: 'Common', shape: 'Delta', path: './assets/kites/Common/09_Tangerine_Track_Delta.png' },
    { id: 10, name: 'Glacier Sprint', rarity: 'Common', shape: 'Tukkal', path: './assets/kites/Common/10_Glacier_Sprint_Tukkal.png' },

    { id: 11, name: 'Desi Solar', rarity: 'Uncommon', shape: 'Patang', path: './assets/kites/Uncommon/11_Desi_Solar_Patang.png' },
    { id: 12, name: 'Ultraviolet Sun', rarity: 'Uncommon', shape: 'Rokkaku', path: './assets/kites/Uncommon/12_Ultraviolet_Sun_Rokkaku.png' },
    { id: 13, name: 'Emerald Halo', rarity: 'Uncommon', shape: 'Shield', path: './assets/kites/Uncommon/13_Emerald_Halo_Shield.png' },
    { id: 14, name: 'Coral Dawn', rarity: 'Uncommon', shape: 'Delta', path: './assets/kites/Uncommon/14_Coral_Dawn_Delta.png' },
    { id: 15, name: 'Azure Orbit', rarity: 'Uncommon', shape: 'Tukkal', path: './assets/kites/Uncommon/15_Azure_Orbit_Tukkal.png' },
    { id: 16, name: 'River Current', rarity: 'Uncommon', shape: 'Patang', path: './assets/kites/Uncommon/16_River_Current_Patang.png' },
    { id: 17, name: 'Saffron Waves', rarity: 'Uncommon', shape: 'Rokkaku', path: './assets/kites/Uncommon/17_Saffron_Waves_Rokkaku.png' },
    { id: 18, name: 'Purple Tide', rarity: 'Uncommon', shape: 'Shield', path: './assets/kites/Uncommon/18_Purple_Tide_Shield.png' },
    { id: 19, name: 'Jade Stream', rarity: 'Uncommon', shape: 'Delta', path: './assets/kites/Uncommon/19_Jade_Stream_Delta.png' },
    { id: 20, name: 'Royal Sunset', rarity: 'Uncommon', shape: 'Tukkal', path: './assets/kites/Uncommon/20_Royal_Sunset_Tukkal.png' },

    { id: 21, name: 'Truck Art Bloom', rarity: 'Rare', shape: 'Patang', path: './assets/kites/Rare/21_Truck_Art_Bloom_Patang.png' },
    { id: 22, name: 'Jasmine Jewel', rarity: 'Rare', shape: 'Rokkaku', path: './assets/kites/Rare/22_Jasmine_Jewel_Rokkaku.png' },
    { id: 23, name: 'Lotus Festival', rarity: 'Rare', shape: 'Shield', path: './assets/kites/Rare/23_Lotus_Festival_Shield.png' },
    { id: 24, name: 'Mehfil Gold', rarity: 'Rare', shape: 'Delta', path: './assets/kites/Rare/24_Mehfil_Gold_Delta.png' },
    { id: 25, name: 'Basant Mosaic', rarity: 'Rare', shape: 'Tukkal', path: './assets/kites/Rare/25_Basant_Mosaic_Tukkal.png' },
    { id: 26, name: 'Peacock Crown', rarity: 'Rare', shape: 'Patang', path: './assets/kites/Rare/26_Peacock_Crown_Patang.png' },
    { id: 27, name: 'Parrot Parade', rarity: 'Rare', shape: 'Rokkaku', path: './assets/kites/Rare/27_Parrot_Parade_Rokkaku.png' },
    { id: 28, name: 'Kingfisher Wing', rarity: 'Rare', shape: 'Shield', path: './assets/kites/Rare/28_Kingfisher_Wing_Shield.png' },
    { id: 29, name: 'Rose Feather', rarity: 'Rare', shape: 'Delta', path: './assets/kites/Rare/29_Rose_Feather_Delta.png' },
    { id: 30, name: 'Sunbird', rarity: 'Rare', shape: 'Tukkal', path: './assets/kites/Rare/30_Sunbird_Tukkal.png' },

    { id: 31, name: 'Thunder Volt', rarity: 'Epic', shape: 'Patang', path: './assets/kites/Epic/31_Thunder_Volt_Patang.png' },
    { id: 32, name: 'Neon Venom', rarity: 'Epic', shape: 'Rokkaku', path: './assets/kites/Epic/32_Neon_Venom_Rokkaku.png' },
    { id: 33, name: 'Plasma Strike', rarity: 'Epic', shape: 'Shield', path: './assets/kites/Epic/33_Plasma_Strike_Shield.png' },
    { id: 34, name: 'Inferno Bolt', rarity: 'Epic', shape: 'Delta', path: './assets/kites/Epic/34_Inferno_Bolt_Delta.png' },
    { id: 35, name: 'Ice Surge', rarity: 'Epic', shape: 'Tukkal', path: './assets/kites/Epic/35_Ice_Surge_Tukkal.png' },
    { id: 36, name: 'Tiger Storm', rarity: 'Epic', shape: 'Patang', path: './assets/kites/Epic/36_Tiger_Storm_Patang.png' },
    { id: 37, name: 'Snow Tiger', rarity: 'Epic', shape: 'Rokkaku', path: './assets/kites/Epic/37_Snow_Tiger_Rokkaku.png' },
    { id: 38, name: 'Shadow Claw', rarity: 'Epic', shape: 'Shield', path: './assets/kites/Epic/38_Shadow_Claw_Shield.png' },
    { id: 39, name: 'Jungle Hunt', rarity: 'Epic', shape: 'Delta', path: './assets/kites/Epic/39_Jungle_Hunt_Delta.png' },
    { id: 40, name: 'Crimson Claw', rarity: 'Epic', shape: 'Tukkal', path: './assets/kites/Epic/40_Crimson_Claw_Tukkal.png' },

    { id: 41, name: 'Golden Phoenix', rarity: 'Legendary', shape: 'Patang', path: './assets/kites/Legendary/41_Golden_Phoenix_Patang.png' },
    { id: 42, name: 'Frost Phoenix', rarity: 'Legendary', shape: 'Rokkaku', path: './assets/kites/Legendary/42_Frost_Phoenix_Rokkaku.png' },
    { id: 43, name: 'Emerald Phoenix', rarity: 'Legendary', shape: 'Shield', path: './assets/kites/Legendary/43_Emerald_Phoenix_Shield.png' },
    { id: 44, name: 'Cosmic Phoenix', rarity: 'Legendary', shape: 'Delta', path: './assets/kites/Legendary/44_Cosmic_Phoenix_Delta.png' },
    { id: 45, name: 'Solar Phoenix', rarity: 'Legendary', shape: 'Tukkal', path: './assets/kites/Legendary/45_Solar_Phoenix_Tukkal.png' },
    { id: 46, name: 'Galaxy Emperor', rarity: 'Legendary', shape: 'Patang', path: './assets/kites/Legendary/46_Galaxy_Emperor_Patang.png' },
    { id: 47, name: 'Celestial Ruby', rarity: 'Legendary', shape: 'Rokkaku', path: './assets/kites/Legendary/47_Celestial_Ruby_Rokkaku.png' },
    { id: 48, name: 'Aurora King', rarity: 'Legendary', shape: 'Shield', path: './assets/kites/Legendary/48_Aurora_King_Shield.png' },
    { id: 49, name: 'Nebula Gold', rarity: 'Legendary', shape: 'Delta', path: './assets/kites/Legendary/49_Nebula_Gold_Delta.png' },
    { id: 50, name: 'Midnight Star', rarity: 'Legendary', shape: 'Tukkal', path: './assets/kites/Legendary/50_Midnight_Star_Tukkal.png' }
];
