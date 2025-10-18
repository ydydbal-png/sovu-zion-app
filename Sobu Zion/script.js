// --- 1. הגדרת נתוני המסלול והשערים (מעודכן: אזהרת כהנים לאחר שער השבטים) ---
const GATES = [
    { name: "הכותל המערבי (תחנה 0)", lat: 31.7766, lon: 35.2351, content: "ברוכים הבאים לסיור! כאן מתחילים, עם מבט אל שער המוגרבים.", image: "kotel.jpg", isKohanimWarning: false },
    { name: "שער השלשלת", lat: 31.7772, lon: 35.2345, content: "שער השלשלת מוביל אל רחוב השלשלת ההיסטורי...", image: "shalshelet.jpg", isKohanimWarning: false },
    { name: "שער הכותנה", lat: 31.7777, lon: 35.2339, content: "שער הכותנה הוא מהיפים שבשערי הר הבית...", image: "kutna.jpg", isKohanimWarning: false },
    { name: "שער הברזל", lat: 31.7782, lon: 35.2333, content: "שער קטן יחסית, נמצא בסמטאות הצרות...", image: "barzel.jpg", isKohanimWarning: false },
    { name: "שער המשגיח", lat: 31.7791, lon: 35.2327, content: "שער המשגיח (אל-מטרח) הוא שער קטן ופחות מוכר...", image: "mashgiah.jpg", isKohanimWarning: false },
    { name: "שער הצאן", lat: 31.7818, lon: 35.2366, content: "שער הצאן נמצא בפינה הצפון-מזרחית. הסיור ממשיך לאורך החומה החיצונית.", image: "tzoan.jpg", isKohanimWarning: false }, 
    { name: "שער החשוך", lat: 31.7820, lon: 35.2372, content: "שער קטן לאורך החומה הצפונית-מזרחית...", image: "hashuh.jpg", isKohanimWarning: false },
    { name: "שער הסליחה", lat: 31.7821, lon: 35.2375, content: "שער הסליחה, הממוקם בקרבת שער האריות...", image: "sliha.jpg", isKohanimWarning: false },
    { name: "שער השבטים", lat: 31.7813, lon: 35.2378, content: "השער בפינה הצפון-מזרחית של הר הבית. **מכאן אנו פונים דרומה, ועלינו להיזהר מטומאת מת.**", image: "shvatim.jpg", isKohanimWarning: true }, // **נקודת אזהרת הכהנים**
    { name: "שער הרחמים (שער הזהב)", lat: 31.7801, lon: 35.2384, content: "שער אטום זה הוא סמל לתקווה משיחית...", image: "rahamim.jpg", isKohanimWarning: false },
    { name: "שער המזרח (שער האריות)", lat: 31.7794, lon: 35.2384, content: "שער האריות, דרכו נכנסו הצנחנים במלחמת ששת הימים...", image: "arayot.jpg", isKohanimWarning: false },
    { name: "שערי חולדה", lat: 31.7749, lon: 35.2363, content: "שערי חולדה הם השערים המקוריים ששימשו לכניסה להר הבית...", image: "hulda.jpg", isKohanimWarning: false },
    { name: "שער האשפות (סיום)", lat: 31.7747, lon: 35.2356, content: "נקודת סיום המסלול. המסלול מסתיים כאן, כפי שהחל, בכותל המערבי. תודה שבאת!", image: "ashpot.jpg", isKohanimWarning: false },
];

let myMap;
let markers = [];
let routeLine;
let currentGateIndex = 0;
const MIN_DISTANCE_TO_TRIGGER_GATE_M = 30; // 30 מטר - מרחק קריטי להגעה לשער
const GEOLOCATION_OPTIONS = { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 };

const SCREENS = {
    START_MENU: 'start-menu',
    MAP_SECTION: 'map-section',
    ABOUT_SCREEN: 'about-screen',
    GATE_SCREEN: 'gate-screen'
};

// --- 2. פונקציות ליבה וניווט ---

/**
 * מציג מסך יחיד ומסתיר את כל השאר
 */
function showScreen(screenId) {
    // הסתרת כל המסכים הראשיים
    document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden'));
    
    // הצגת המסך המבוקש
    document.getElementById(screenId).classList.remove('hidden');
    document.getElementById(SCREENS.GATE_SCREEN).classList.add('hidden'); // וודא שמסך שער סגור
}

/**
 * פונקציה לחישוב מרחק בין שתי נקודות GPS (במטרים)
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}

/**
 * מאתחל את המפה באמצעות Leaflet ומשרטט את המסלול
 */
function initializeMap() {
    // מונע טעינה חוזרת
    if (myMap) myMap.remove();

    // הגדרת המפה על המיקום המרכזי (ירושלים העתיקה)
    myMap = L.map('mapid').setView([31.7770, 35.2350], 16); 

    // הוספת שכבת מפות (OpenStreetMap)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
    }).addTo(myMap);

    // שרטוט המסלול
    const routeCoords = GATES.map(gate => [gate.lat, gate.lon]);
    
    // שרטוט קו המסלול
    routeLine = L.polyline(routeCoords, {color: '#0A3D62', weight: 4, opacity: 0.8, dashArray: '10, 5'}).addTo(myMap);

    // הוספת מרקרים (נקודות ציון) עם עיצוב שונה
    markers = GATES.map((gate, index) => {
        const marker = L.marker([gate.lat, gate.lon], {
            icon: L.divIcon({
                className: 'gate-marker',
                html: `<div style="background-color: #B8860B; color: white; border-radius: 50%; width: 30px; height: 30px; line-height: 30px; text-align: center; font-weight: bold;">${index + 1}</div>`,
                iconSize: [30, 30]
            })
        }).addTo(myMap);

        marker.bindPopup(`<b>${index + 1}. ${gate.name}</b>`);
        
        // אירוע לחיצה על מרקר - פתיחת מסך השער
        marker.on('click', () => {
            currentGateIndex = index; 
            displayGate(index);
        });
        return marker;
    });

    // מרכז את המפה על כל המסלול רק פעם אחת בטעינה הראשונית
    myMap.fitBounds(routeLine.getBounds()); 

    // הפעלת מעקב מיקום המשתמש (GPS)
    myMap.locate({watch: true, setView: false, maxZoom: 18, enableHighAccuracy: true}); 
    myMap.on('locationfound', onLocationFound);
    myMap.on('locationerror', (e) => {
        console.error("שגיאה ב-GPS:", e.message);
        document.getElementById('current-gate-display').textContent = '⚠️ שגיאת GPS. אשר גישה למיקום.';
    });
}

/**
 * פונקציה המופעלת כאשר ה-GPS מוצא את מיקום המשתמש
 */
function onLocationFound(e) {
    const userLat = e.latlng.lat;
    const userLon = e.latlng.lng;

    // הוספת עיגול המיקום של המשתמש והסמן
    if (!myMap.userCircle) {
        myMap.userCircle = L.circle(e.latlng, {radius: e.accuracy, color: 'blue', fillColor: '#3388ff', fillOpacity: 0.5}).addTo(myMap);
        myMap.userMarker = L.marker(e.latlng, {
            icon: L.divIcon({className: 'user-marker-icon', html: '👤', iconSize: [20, 20]})
        }).addTo(myMap);
        // מרכז את המפה על המשתמש בפעם הראשונה
        myMap.setView(e.latlng, 18);
    } else {
        myMap.userCircle.setLatLng(e.latlng).setRadius(e.accuracy);
        myMap.userMarker.setLatLng(e.latlng);
    }
    
    // בודק קרבה לשער הבא
    checkProximity(userLat, userLon);
}

/**
 * מחשב מרחק ובודק האם המשתמש הגיע ליעד
 */
function checkProximity(userLat, userLon) {
    if (currentGateIndex >= GATES.length) return; 

    const targetGate = GATES[currentGateIndex];
    const distance = calculateDistance(userLat, userLon, targetGate.lat, targetGate.lon);
    
    // הצגת מידע ניווט
    document.getElementById('current-gate-display').innerHTML = 
        `📍 **השער הבא:** ${targetGate.name} <br> **מרחק:** ${distance.toFixed(0)} מטר`;

    if (distance < MIN_DISTANCE_TO_TRIGGER_GATE_M) {
        // המשתמש הגיע לשער!
        displayGate(currentGateIndex);
    }
}

/**
 * מציג את תוכן השער
 */
function displayGate(index) {
    const gate = GATES[index];
    const nextBtn = document.getElementById('next-gate-btn');
    
    document.getElementById('gate-title').textContent = `${index + 1}. ${gate.name}`;
    document.getElementById('gate-content').innerHTML = `<p class="gate-subtitle">${gate.content}</p>`;
    document.getElementById('gate-image').src = `images/${gate.image}`;
    
    // בקרת כפתור לשער הבא
    if (index < GATES.length - 1) {
        nextBtn.classList.remove('hidden');
    } else {
        nextBtn.classList.add('hidden');
        alert("סיום הסיור המדהים! תודה שבחרת ב'סובו ציון'.");
    }
    
    // בקרת אזהרת כהנים
    if (gate.isKohanimWarning) {
        document.getElementById('kohanim-warning').classList.remove('hidden');
    } else {
        document.getElementById('kohanim-warning').classList.add('hidden');
    }

    document.getElementById(SCREENS.GATE_SCREEN).classList.remove('hidden');
}

/**
 * פונקציה להקראת טקסט (Speech Synthesis API)
 */
function readContentAloud(text) {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'he-IL';
        utterance.rate = 1; 
        window.speechSynthesis.speak(utterance);
    } else {
        alert("הדפדפן שלך אינו תומך בהקראת טקסט.");
    }
}


// --- 3. אירועים (Events) וניהול זרימה ---

document.addEventListener('DOMContentLoaded', () => {
    
    // התחל תמיד במסך הראשי
    showScreen(SCREENS.START_MENU);
    
    // כפתור: התחל סיבוב שערים (מהכותל)
    document.getElementById('start-tour-btn').addEventListener('click', () => {
        currentGateIndex = 0; // מתחילים מהכותל
        showScreen(SCREENS.MAP_SECTION);
        initializeMap();
    });

    // כפתור: מצא את השער הקרוב אליי
    document.getElementById('find-nearest-btn').addEventListener('click', () => {
        showScreen(SCREENS.MAP_SECTION);
        initializeMap();
        
        if (!navigator.geolocation) {
            alert("המכשיר אינו תומך ב-Geolocation.");
            return;
        }

        // לוגיקת מציאת השער הקרוב
        navigator.geolocation.getCurrentPosition(position => {
            const userLat = position.coords.latitude;
            const userLon = position.coords.longitude;
            
            let nearestGate = null;
            let minDistance = Infinity;

            GATES.forEach((gate, index) => {
                const distance = calculateDistance(userLat, userLon, gate.lat, gate.lon);
                if (distance < minDistance) {
                    minDistance = distance;
                    nearestGate = { ...gate, index, distance };
                }
            });

            if (nearestGate) {
                alert(`השער הקרוב אליך הוא: ${nearestGate.name} (${minDistance.toFixed(0)} מטר). הסיור יתחיל משם.`);
                currentGateIndex = nearestGate.index;
                myMap.setView([userLat, userLon], 18); 
                if (minDistance < MIN_DISTANCE_TO_TRIGGER_GATE_M) {
                    displayGate(nearestGate.index);
                }
            }
        }, (error) => { alert("שגיאה בגישה למיקום: " + error.message); });
    });

    // כפתור: הצג אודות
    document.getElementById('show-about-btn').addEventListener('click', () => {
        showScreen(SCREENS.ABOUT_SCREEN);
    });
    
    // כפתור: חזור לתפריט הראשי (ממסך אודות)
    document.getElementById('back-from-about-btn').addEventListener('click', () => {
        showScreen(SCREENS.START_MENU);
    });

    // כפתור: חזור לתפריט הראשי (ממסך מפה)
    document.getElementById('back-to-menu-btn').addEventListener('click', () => {
        showScreen(SCREENS.START_MENU);
    });

    // כפתור שער הבא
    document.getElementById('next-gate-btn').addEventListener('click', () => {
        currentGateIndex++;
        document.getElementById(SCREENS.GATE_SCREEN).classList.add('hidden');
        if (currentGateIndex < GATES.length) {
            myMap.setView([GATES[currentGateIndex].lat, GATES[currentGateIndex].lon], 18);
            document.getElementById('current-gate-display').innerHTML = `📍 **יעד חדש:** ${GATES[currentGateIndex].name}. התחל ללכת!`;
        }
    });

    // כפתור סגור (סגירת מסך התוכן)
    document.getElementById('close-gate-btn').addEventListener('click', () => {
        document.getElementById(SCREENS.GATE_SCREEN).classList.add('hidden');
    });

    // כפתור הקרא לי
    document.getElementById('read-aloud-btn').addEventListener('click', () => {
        const textToRead = document.getElementById('gate-content').textContent;
        readContentAloud(textToRead);
    });

    // כפתור מסלול חלופי לכהנים
    document.getElementById('kohanim-route-btn').addEventListener('click', () => {
        alert("המסלול החלופי הופעל! אנא עבור להליכה על הכביש החיצוני המקיף את העיר העתיקה מזרחית. (בגרסה אמיתית, המפה תשרטט נתיב חדש).");
        document.getElementById(SCREENS.GATE_SCREEN).classList.add('hidden');
    });

});