// تهيئة الخريطة مع طبقة الأقمار الصناعية
var map = L.map('map', {
  center: [26.3927, 50.1920],
  zoom: 9,
  layers: [
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
      maxZoom: 19
    })
  ]
});

  

// إضافة طبقة طرق شفافة فوق الأقمار الصناعية
var roadsLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors',
  maxZoom: 19,
  opacity: 0.3
}).addTo(map);

// إضافة عناصر تحكم بالطبقات
var baseLayers = {
  'الأقمار الصناعية': L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19
  }),
  'الخريطة العادية': L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19
  })
};

var overlayMaps = {
  'الطرق': roadsLayer
};

L.control.layers(baseLayers, overlayMaps, {position: 'topright'}).addTo(map);

// إنشاء مجموعة طبقات للمساجد
const markers = L.layerGroup().addTo(map);

// العناصر الرئيسية
const mosquePopup = document.getElementById('mosquePopup');
let currentPopup = null;

let mosqueMarkers = [];
let allMosques = [];
let currentMosque = null;

// إخفاء النافذة المنبثقة عند النقر على الخريطة
map.on('click', function() {
  if (mosquePopup) {
    mosquePopup.style.display = 'none';
    currentPopup = null;
  }
});

// منع إغلاق النافذة المنبثقة عند النقر عليها
document.getElementById('mosquePopup').addEventListener('click', function(e) {
  e.stopPropagation();
});

// دالة فتح الشريط الجانبي
function openSidebar() {
  const sidebar = document.getElementById('sidebar');
  sidebar.classList.add('show');
  document.addEventListener('click', handleOutsideClick);
}

// دالة إغلاق الشريط الجانبي
function closeSidebar() {
  const sidebar = document.getElementById('sidebar');
  sidebar.classList.remove('show');
  document.removeEventListener('click', handleOutsideClick);
  currentMosque = null;
}

// إغلاق الشريط عند النقر خارجه
function handleOutsideClick(event) {
  const sidebar = document.getElementById('sidebar');
  const searchBox = document.getElementById('searchBox');
  
  if (!sidebar.contains(event.target) && !searchBox.contains(event.target)) {
    closeSidebar();
  }
}

const icons = {
  " مكتملة": L.icon({
    iconUrl: 'icons/mosque_built.png',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  }),
  "قيد التنفيذ": L.icon({
    iconUrl: 'icons/mosque_under_construction.png',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  }),
  "أرض": L.icon({
    iconUrl: 'icons/mosque_land.png',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  }),
  "تحتاج للدعم": L.icon({
    iconUrl: 'icons/mosque_built.png',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  })
};

// تحميل الملفات الثلاثة مع تصنيف كل ملف
Promise.all([
  fetch("mosques3.csv").then(res => res.text()),
  fetch("mosques2.csv").then(res => res.text()),
  fetch("mosques1.csv").then(res => res.text()),
  fetch("mosques.csv").then(res => res.text()),
]).then(([builtCSV, underCSV, landCSV, land1CSV]) => {
  const built = Papa.parse(builtCSV, { header: true }).data.map(d => ({ ...d, "الفئة": "مكتملة" }));
  const under = Papa.parse(underCSV, { header: true }).data.map(d => ({ ...d, "الفئة": "قيد التنفيذ" }));
  const land = Papa.parse(landCSV, { header: true }).data.map(d => ({ ...d, "الفئة": "أرض" }));
  const land1 = Papa.parse(land1CSV, { header: true }).data.map(d => ({ ...d, "الفئة": "تحتاج للدعم" }));

  allMosques = [...built, ...under, ...land, ...land1].filter(r =>
    r["اسم المسجد"] && r["الاحداثي الشمالي Y"] && r["الاحداثي الشرقي X"]
  );

  renderMosques(allMosques);
});

// متغير لتخزين العلامة النشطة الحالية
let activeMarker = null;

// عرض المساجد على الخريطة
function renderMosques(data) {
  // مسح العلامات الحالية
  markers.clearLayers();
  mosqueMarkers = [];
  
  // إضافة كل مسجد إلى الخريطة
  data.forEach(mosque => {
    if (!mosque["الاحداثي الشمالي Y"] || !mosque["الاحداثي الشرقي X"]) return;
    
    // تحديد فئة الأيقونة بناءً على حالة البناء
   let iconClass = '';
switch(mosque["الفئة"]) {
  case 'مكتملة':
    iconClass = 'completed';
    break;
  case 'قيد التنفيذ':
    iconClass = 'under-construction';
    break;
  case 'أرض':
    iconClass = 'land';
    break;
   case 'تحتاج للدعم':
    iconClass = 'needs-support';
    break;
  default:
    iconClass = 'completed';
}

    
    // إنشاء عنصر HTML مخصص للعلامة
    const mosqueName = mosque["اسم المسجد"] || 'مسجد';
    const markerHtml = `
      <div class="mosque-marker">
        <div class="mosque-name">${mosqueName}</div>
        <div class="mosque-icon ${iconClass}"></div>
      </div>
    `;
    
    // إنشاء علامة مخصصة مع الأيقونة
    const marker = L.marker(
      [parseFloat(mosque["الاحداثي الشمالي Y"]), parseFloat(mosque["الاحداثي الشرقي X"])],
      {
        icon: L.divIcon({
          className: '',
          html: markerHtml,
          iconSize: [60, 60],
          iconAnchor: [30, 60],
          popupAnchor: [0, -60]
        })
      }
    );
    
    // إعداد بيانات المسجد
  const mosqueData = {
 
  category: mosque["الفئة"]              || "",
  mosquetag: mosque["tag"]    ||"",
  name:     mosque["اسم المسجد"]        || "",
  city:     mosque["المدينة - القرية"]   || "",
  province: mosque["المحافظة"]           || "",
  lat:      parseFloat(mosque["الاحداثي الشمالي Y"]),
  lng:      parseFloat(mosque["الاحداثي الشرقي X"]),

  // حقول السعة والصيانة
  capacity:         mosque["الطاقة الاستيعابة "]   || "غير محددة",
  maintenanceItem:  mosque["بند الصيانة  "]         || "غير محددة",
  
  // روابط ومساحات
  projectLink:      mosque["رابط المشروع"]         || "",
  approxProjectArea:mosque["space"]   || " محددة",
  mosqueArea:       mosque["مساحة المسجد"]         || " محددة",
  emhouse: mosque["سكن إمام"] || "لايوجد",
  mohouse: mosque["سكن الموذن"] || "نعم",
  // تاريخ وحالة
  yearBuilt:        mosque["سنة البناء"]           || "غير محددة",
  status:           mosque["حالة المسجد"]          || "غير محددة",

  // مرافق المسجد
  mensPrayer:       mosque["مصلى الرجال"]          || "غير محدد",
  mensWC:           mosque["دورات مياه الرجال"]     || "غير محددة",
  womensPrayer:     mosque["مصلى النساء"]          || "غير محدد",
  womensWC:         mosque["دورات النساء"]         || "غير محددة",
  guardRoom:        mosque["غرفة الحارس"]          || "غير محددة",
  storage:          mosque["مستودع"]               || "غير محدد",
  quranCircles:     mosque["حلقات التحفيظ"]        || "غير محدد"


};
    // ربط بيانات المسجد بالعلامة
    marker.mosqueData = mosqueData;
    
    // إضافة حدث النقر على العلامة
    marker.on('click', function(e) {
      // إزالة الفئة النشطة من العلامة السابقة
      if (activeMarker) {
        const prevElement = activeMarker.getElement();
        if (prevElement) {
          prevElement.querySelector('.mosque-marker')?.classList.remove('active');
        }
      }
      
      // إضافة الفئة النشطة للعلامة الحالية
      const markerElement = this.getElement();
      if (markerElement) {
        markerElement.querySelector('.mosque-marker')?.classList.add('active');
      }
      
      // تحديث العلامة النشطة الحالية
      activeMarker = this;
      
      // عرض تفاصيل المسجد
      showMosqueDetails(mosqueData, this.getLatLng(), e.originalEvent);
      
      // التكبير إلى موقع المسجد
      map.flyTo(this.getLatLng(), 16, {
        duration: 0.5,
        animate: true
      });
    });
    
    // إضافة العلامة إلى المجموعة
    markers.addLayer(marker);
    mosqueMarkers.push({
      marker: marker,
      mosque: mosqueData
    });
  });
  
  // إذا كان هناك مساجد، قم بتكبير الخريطة لتظهر الكل
  if (data.length > 0) {
    const group = new L.featureGroup(mosqueMarkers.map(m => m.marker));
    map.fitBounds(group.getBounds().pad(0.1));
  }
}





// عرض تفاصيل المسجد في الشريط الجانبي
function showMosqueDetails(mosque, latlng, event) {
  // حفظ المسجد الحالي
  currentMosque = mosque;
document.getElementById('mosque-name').textContent               = mosque.name;
document.getElementById('mosque-location').textContent           = `${mosque.city} – ${mosque.province}`;

document.getElementById('mosque-capacity').textContent           = mosque.capacity;

document.getElementById('mosque-tag').textContent               = mosque.mosquetag;
document.getElementById('mosque-area').textContent               = mosque.mosqueArea;
document.getElementById('mosque-year').textContent               = mosque.yearBuilt;
document.getElementById('mosque-em-house').textContent            =mosque.emhouse;
document.getElementById('mosque-mo-house').textContent            =mosque.mohouse;
//document.getElementById('mosque-project-link').textContent        = mosque.projectLink;


document.getElementById('mosque-mens-prayer-room').textContent    = mosque.mensPrayer;
document.getElementById('mosque-mens-wc').textContent             = mosque.mensWC;
document.getElementById('mosque-womens-prayer-room').textContent  = mosque.womensPrayer;
document.getElementById('mosque-womens-wc').textContent           = mosque.womensWC;

document.getElementById('mosque-guard-room').textContent          = mosque.guardRoom;
document.getElementById('mosque-storage').textContent             = mosque.storage;
document.getElementById('mosque-quran-circles').textContent       = mosque.quranCircles;
// عوضاً عن textContent فقط:


  // فتح الشريط الجانبي
  openSidebar();
  
  // إغلاق أي نافذة منبثقة مفتوحة
  if (currentPopup) {
    currentPopup.style.display = 'none';
    currentPopup = null;
  }
  
  // التمرير لأعلى الشريط الجانبي
  const sidebarContent = document.querySelector('.sidebar-content');
  if (sidebarContent) {
    sidebarContent.scrollTop = 0;
  }
  
  // إيقاف انتشار الحدث لمنع إغلاق الشريط
  if (event) {
    event.stopPropagation();
  }
  
  // التكبير إلى موقع المسجد إذا كانت الإحداثيات متوفرة
  if (latlng) {
    map.flyTo(latlng, 16, {
      duration: 0.5,
      animate: true
    });
  }
  
  // إيقاف انتشار الحدث لمنع إغلاق الشريط
  if (event) {
    event.stopPropagation();
  }
}

// عرض كل المساجد
function showAllMosques() {
  renderMosques(allMosques);
  map.setView([26.4207, 50.0888], 9);
  closeSidebar();
}

// البحث عن المساجد
function searchMosque() {
  const searchTerm = document.getElementById('searchInput').value.trim().toLowerCase();

  if (!searchTerm) {
    showAllMosques();
    return;
  }

  const searchResults = allMosques.filter(mosque => {
    const mosqueName = (mosque["اسم المسجد"] || '').toLowerCase();
    const mosqueCity = (mosque["المدينة - القرية"] || '').toLowerCase();
    const mosqueProvince = (mosque["المحافظة"] || '').toLowerCase();

    return (
      mosqueName.includes(searchTerm) ||
      mosqueCity.includes(searchTerm) ||
      mosqueProvince.includes(searchTerm)
    );
  });

  if (searchResults.length > 0) {
    renderMosques(searchResults);

    if (searchResults.length === 1) {
      const mosque = searchResults[0];

      if (mosque.lat && mosque.lng) {
        map.flyTo([mosque.lat, mosque.lng], 16, {
          duration: 0.5,
          animate: true
        });

        showMosqueDetails(mosque);
      }
    } else {
      const bounds = L.latLngBounds(
        searchResults
          .filter(m => m.lat && m.lng)
          .map(m => [m.lat, m.lng])
      );
      map.fitBounds(bounds, { padding: [50, 50] });

      closeSidebar();
    }
  } else {
    alert('لم يتم العثور على نتائج');
  }
}

function filterMosques() {
  const filterValue = document.getElementById('filterSelect').value;
  
  if (filterValue === 'all') {
    renderMosques(allMosques);
  } else {
    const filtered = allMosques.filter(mosque => mosque["الفئة"] === filterValue);
    renderMosques(filtered);
  }
  
  closeSidebar();
}
