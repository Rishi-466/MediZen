
export interface City {
    name: string;
    country: string;
    lat: number;
    lng: number;
    population?: number;
}

export const majorCities: City[] = [
    { name: "New York", country: "USA", lat: 40.7128, lng: -74.0060 },
    { name: "London", country: "UK", lat: 51.5074, lng: -0.1278 },
    { name: "Tokyo", country: "Japan", lat: 35.6762, lng: 139.6503 },
    { name: "Mumbai", country: "India", lat: 19.0760, lng: 72.8777 },
    { name: "São Paulo", country: "Brazil", lat: -23.5505, lng: -46.6333 },
    { name: "Cairo", country: "Egypt", lat: 30.0444, lng: 31.2357 },
    { name: "Sydney", country: "Australia", lat: -33.8688, lng: 151.2093 },
    { name: "Moscow", country: "Russia", lat: 55.7558, lng: 37.6173 },
    { name: "Beijing", country: "China", lat: 39.9042, lng: 116.4074 },
    { name: "Paris", country: "France", lat: 48.8566, lng: 2.3522 },
    { name: "Berlin", country: "Germany", lat: 52.5200, lng: 13.4050 },
    { name: "Cape Town", country: "South Africa", lat: -33.9249, lng: 18.4241 },
    { name: "Mexico City", country: "Mexico", lat: 19.4326, lng: -99.1332 },
    { name: "Singapore", country: "Singapore", lat: 1.3521, lng: 103.8198 },
    { name: "Dubai", country: "UAE", lat: 25.2048, lng: 55.2708 }
];
