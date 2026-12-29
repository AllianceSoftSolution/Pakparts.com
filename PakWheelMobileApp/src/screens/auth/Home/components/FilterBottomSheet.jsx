// import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   FlatList,
//   Image,
//   Modal,
//   Animated,
//   Dimensions,
//   Pressable,
//   ActivityIndicator,
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";

// const { height: SCREEN_H } = Dimensions.get("window");

// // ✅ ALL + A-Z
// const FALLBACK_LETTERS = [
//   "All",
//   ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)),
// ];

// // ✅ Fallback popular brands (instead of car models)
// const FALLBACK_POPULAR_BRANDS = [
//   "Toyota",
//   "Honda",
//   "Ford",
//   "BMW",
//   "Mercedes",
//   "Nissan",
//   "Hyundai",
//   "Chevrolet",
// ];

// // Fallback brands (render grid even before API is ready)
// const FALLBACK_BRANDS_LONG = Array.from({ length: 36 }).map((_, i) => {
//   const base = [
//     {
//       id: "toyota",
//       name: "Toyota",
//       image:
//         "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/Toyota_carlogo.svg/512px-Toyota_carlogo.svg.png",
//     },
//     {
//       id: "tesla",
//       name: "Tesla",
//       image:
//         "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Tesla_T_symbol.svg/512px-Tesla_T_symbol.svg.png",
//     },
//     {
//       id: "lambo",
//       name: "Lamborghini",
//       image:
//         "https://upload.wikimedia.org/wikipedia/en/thumb/d/df/Lamborghini_Logo.svg/512px-Lamborghini_Logo.svg.png",
//     },
//   ][i % 3];

//   return { ...base, id: `${base.id}-${i}` };
// });

// // Helper to support different backend response shapes
// const normalizeList = (json) =>
//   json?.data?.brands ||
//   json?.data?.items ||
//   json?.data?.data ||
//   json?.data ||
//   json?.brands ||
//   json?.items ||
//   [];

// async function fetchJson(url, signal) {
//   const res = await fetch(url, {
//     method: "GET",
//     signal,
//     headers: { "Content-Type": "application/json" },
//   });
//   const json = await res.json().catch(() => ({}));
//   if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
//   return json;
// }

// const BrandCard = React.memo(function BrandCard({
//   item,
//   selected,
//   onPress,
//   apiBaseUrl,
// }) {
//   const raw = item?.image || item?.logo || item?.logoUrl || "";
//   const uri =
//     typeof raw === "string" && raw.startsWith("http")
//       ? raw
//       : `${apiBaseUrl || ""}${raw}`;

//   return (
//     <TouchableOpacity
//       activeOpacity={0.88}
//       onPress={() => onPress(item)}
//       style={[styles.brandCard, selected && styles.brandCardSelected]}
//     >
//       <Image source={{ uri }} style={styles.brandLogo} resizeMode="contain" />
//       <Text style={styles.brandName} numberOfLines={1}>
//         {item?.name || ""}
//       </Text>
//     </TouchableOpacity>
//   );
// });

// export default function FilterBottomSheet({
//   visible,
//   onClose,
//   apiBaseUrl,
//   onSelectPopularSearch,
//   onSelectBrand,
//   hideTopSearch = false,
// }) {
//   const translateY = useRef(new Animated.Value(SCREEN_H)).current;

//   const LIMIT = 24;

//   const [letters, setLetters] = useState(FALLBACK_LETTERS);
//   const [selectedLetter, setSelectedLetter] = useState("All");

//   // ✅ Popular brands (not car models)
//   const [popularBrands, setPopularBrands] = useState([]);

//   // ✅ All brands (master list for local filtering)
//   const [allBrands, setAllBrands] = useState([]);
  
//   // ✅ Displayed brands (filtered by letter)
//   const [displayedBrands, setDisplayedBrands] = useState([]);
  
//   const [selectedBrandId, setSelectedBrandId] = useState(null);

//   // Pagination (for API-based approach)
//   const [page, setPage] = useState(1);
//   const [hasNextPage, setHasNextPage] = useState(true);

//   const [loadingInitial, setLoadingInitial] = useState(false);
//   const [loadingMore, setLoadingMore] = useState(false);

//   const abortRef = useRef(null);

//   // ✅ Slightly less than full screen; smaller if top search is hidden
//   const SHEET_HEIGHT = hideTopSearch ? SCREEN_H * 0.72 : SCREEN_H * 0.82;

//   const endpoints = useMemo(() => {
//     return {
//       // ✅ Popular brands endpoint (or fallback to regular brands)
//       popularBrands: `${apiBaseUrl}/api/brands/popular`,
//       // Optional endpoint for available letters
//       brandLetters: `${apiBaseUrl}/api/brands/letters`,
//       // ✅ Brands endpoint - supports letter filtering
//       brands: ({ letter = "All", page = 1, limit = LIMIT }) => {
//         const params = new URLSearchParams();
//         if (letter && letter !== "All") {
//           params.append("letter", letter);
//         }
//         params.append("page", page);
//         params.append("limit", limit);
//         return `${apiBaseUrl}/api/brands?${params.toString()}`;
//       },
//       // ✅ All brands (for local filtering fallback)
//       allBrands: `${apiBaseUrl}/api/brands?limit=500`,
//     };
//   }, [apiBaseUrl, LIMIT]);

//   const openSheet = useCallback(() => {
//     Animated.timing(translateY, {
//       toValue: 0,
//       duration: 220,
//       useNativeDriver: true,
//     }).start();
//   }, [translateY]);

//   const closeSheet = useCallback(() => {
//     Animated.timing(translateY, {
//       toValue: SHEET_HEIGHT + 60,
//       duration: 200,
//       useNativeDriver: true,
//     }).start(({ finished }) => {
//       if (finished) onClose && onClose();
//     });
//   }, [onClose, translateY, SHEET_HEIGHT]);

//   useEffect(() => {
//     if (visible) openSheet();
//     else translateY.setValue(SHEET_HEIGHT + 60);
//   }, [visible, openSheet, translateY, SHEET_HEIGHT]);

//   const stopPreviousRequest = () => {
//     if (abortRef.current) abortRef.current.abort();
//     abortRef.current = new AbortController();
//     return abortRef.current;
//   };

//   // ✅ Filter brands by selected letter (local filtering)
//   const filterBrandsByLetter = useCallback((brands, letter) => {
//     if (!letter || letter === "All") {
//       return brands;
//     }
    
//     const upperLetter = letter.toUpperCase();
//     return brands.filter((brand) => {
//       const name = (brand?.name || "").trim().toUpperCase();
//       return name.startsWith(upperLetter);
//     });
//   }, []);

//   // ✅ Extract available letters from brands
//   const extractAvailableLetters = useCallback((brands) => {
//     const letterSet = new Set();
    
//     brands.forEach((brand) => {
//       const name = (brand?.name || "").trim();
//       if (name.length > 0) {
//         const firstLetter = name[0].toUpperCase();
//         if (/[A-Z]/.test(firstLetter)) {
//           letterSet.add(firstLetter);
//         }
//       }
//     });

//     const sortedLetters = Array.from(letterSet).sort();
//     return ["All", ...sortedLetters];
//   }, []);

//   // ✅ Extract popular brands from the list (first 8 or marked as popular)
//   const extractPopularBrands = useCallback((brands) => {
//     // If brands have isPopular flag, use that
//     const popularOnes = brands.filter((b) => b?.isPopular);
//     if (popularOnes.length >= 4) {
//       return popularOnes.slice(0, 8).map((b) => b?.name || "");
//     }
    
//     // Otherwise, take first 8 brands
//     return brands.slice(0, 8).map((b) => b?.name || "").filter(Boolean);
//   }, []);

//   const loadInitial = useCallback(async () => {
//     const controller = stopPreviousRequest();

//     setLoadingInitial(true);
//     try {
//       // 1) ✅ Fetch all brands first (for local letter filtering)
//       let fetchedBrands = [];
      
//       try {
//         const json = await fetchJson(endpoints.allBrands, controller.signal);
//         const list = normalizeList(json);
//         fetchedBrands = Array.isArray(list) ? list : [];
//       } catch (e) {
//         console.log("Failed to fetch all brands, using fallback");
//         fetchedBrands = FALLBACK_BRANDS_LONG;
//       }

//       // Store all brands for local filtering
//       setAllBrands(fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG);

//       // 2) ✅ Extract and set available letters
//       const availableLetters = extractAvailableLetters(
//         fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG
//       );
//       setLetters(availableLetters.length > 1 ? availableLetters : FALLBACK_LETTERS);

//       // 3) ✅ Set popular brands (brand names, not car models)
//       if (!hideTopSearch) {
//         try {
//           // Try to fetch popular brands from API
//           const popularJson = await fetchJson(
//             endpoints.popularBrands,
//             controller.signal
//           );
//           const popularList = normalizeList(popularJson);
          
//           if (Array.isArray(popularList) && popularList.length) {
//             // Extract brand names
//             const brandNames = popularList
//               .map((b) => b?.name || "")
//               .filter(Boolean)
//               .slice(0, 8);
            
//             setPopularBrands(brandNames.length ? brandNames : FALLBACK_POPULAR_BRANDS);
//           } else {
//             // Extract from fetched brands
//             const extracted = extractPopularBrands(fetchedBrands);
//             setPopularBrands(extracted.length ? extracted : FALLBACK_POPULAR_BRANDS);
//           }
//         } catch (e) {
//           // Fallback: extract from fetched brands
//           const extracted = extractPopularBrands(fetchedBrands);
//           setPopularBrands(extracted.length ? extracted : FALLBACK_POPULAR_BRANDS);
//         }
//       }

//       // 4) ✅ Set displayed brands (all by default)
//       const brandsToDisplay = fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG;
//       setDisplayedBrands(brandsToDisplay);
//       setSelectedLetter("All");

//       // For pagination (if using API-based filtering)
//       setPage(1);
//       setHasNextPage(fetchedBrands.length >= LIMIT);

//     } catch (e) {
//       console.error("Load initial error:", e);
//       setAllBrands(FALLBACK_BRANDS_LONG);
//       setDisplayedBrands(FALLBACK_BRANDS_LONG);
//       setPopularBrands(FALLBACK_POPULAR_BRANDS);
//       setLetters(FALLBACK_LETTERS);
//       setHasNextPage(false);
//     } finally {
//       setLoadingInitial(false);
//     }
//   }, [
//     LIMIT,
//     endpoints,
//     hideTopSearch,
//     extractAvailableLetters,
//     extractPopularBrands,
//   ]);

//   useEffect(() => {
//     if (visible) loadInitial();
//     return () => {
//       if (abortRef.current) abortRef.current.abort();
//     };
//   }, [visible, loadInitial]);

//   // ✅ Handle letter selection - filter locally
//   const handleLetterSelect = useCallback(
//     (letter) => {
//       setSelectedLetter(letter);
      
//       // Filter brands locally
//       const filtered = filterBrandsByLetter(allBrands, letter);
//       setDisplayedBrands(filtered);
      
//       // Reset pagination
//       setPage(1);
//       setHasNextPage(false); // Local filtering doesn't need pagination
//     },
//     [allBrands, filterBrandsByLetter]
//   );

//   // ✅ Alternative: API-based letter filtering (if backend supports it)
//   const loadBrandsByLetterFromAPI = useCallback(
//     async (letter) => {
//       setSelectedLetter(letter);

//       const controller = stopPreviousRequest();
//       setLoadingInitial(true);

//       try {
//         setPage(1);
//         setHasNextPage(true);

//         const json = await fetchJson(
//           endpoints.brands({ letter, page: 1, limit: LIMIT }),
//           controller.signal
//         );

//         const list = normalizeList(json);
//         const arr = Array.isArray(list) ? list : [];
        
//         // ✅ If API doesn't filter, do it locally
//         const filtered = letter === "All" 
//           ? arr 
//           : arr.filter((b) => (b?.name || "").toUpperCase().startsWith(letter.toUpperCase()));
        
//         setDisplayedBrands(filtered.length ? filtered : []);

//         const metaHasNext = json?.meta?.hasNextPage;
//         setHasNextPage(
//           typeof metaHasNext === "boolean" ? metaHasNext : arr.length === LIMIT
//         );
//       } catch (e) {
//         // Fallback to local filtering
//         const filtered = filterBrandsByLetter(allBrands, letter);
//         setDisplayedBrands(filtered);
//         setHasNextPage(false);
//       } finally {
//         setLoadingInitial(false);
//       }
//     },
//     [LIMIT, endpoints, allBrands, filterBrandsByLetter]
//   );

//   const loadMore = useCallback(async () => {
//     // ✅ Skip if using local filtering (all brands already loaded)
//     if (loadingInitial || loadingMore || !hasNextPage) return;
//     if (allBrands.length > 0 && selectedLetter !== "All") return; // Local filtering

//     setLoadingMore(true);
//     const controller = stopPreviousRequest();

//     try {
//       const nextPage = page + 1;

//       const json = await fetchJson(
//         endpoints.brands({ letter: selectedLetter, page: nextPage, limit: LIMIT }),
//         controller.signal
//       );

//       const list = normalizeList(json);
//       const arr = Array.isArray(list) ? list : [];

//       if (!arr.length) {
//         setHasNextPage(false);
//         return;
//       }

//       // Filter if needed
//       const filtered = selectedLetter === "All"
//         ? arr
//         : arr.filter((b) => (b?.name || "").toUpperCase().startsWith(selectedLetter.toUpperCase()));

//       setDisplayedBrands((prev) => {
//         const seen = new Set(prev.map((x) => x?.id || x?._id));
//         const next = filtered.filter((x) => {
//           const key = x?.id || x?._id;
//           if (!key) return true;
//           if (seen.has(key)) return false;
//           seen.add(key);
//           return true;
//         });
//         return [...prev, ...next];
//       });

//       // Also update allBrands for local filtering
//       setAllBrands((prev) => {
//         const seen = new Set(prev.map((x) => x?.id || x?._id));
//         const next = arr.filter((x) => {
//           const key = x?.id || x?._id;
//           if (!key) return true;
//           if (seen.has(key)) return false;
//           seen.add(key);
//           return true;
//         });
//         return [...prev, ...next];
//       });

//       setPage(nextPage);

//       const metaHasNext = json?.meta?.hasNextPage;
//       setHasNextPage(
//         typeof metaHasNext === "boolean" ? metaHasNext : arr.length === LIMIT
//       );
//     } catch (e) {
//       setHasNextPage(false);
//     } finally {
//       setLoadingMore(false);
//     }
//   }, [
//     LIMIT,
//     endpoints,
//     hasNextPage,
//     loadingInitial,
//     loadingMore,
//     page,
//     selectedLetter,
//     allBrands,
//   ]);

//   // ✅ Handle popular brand tap - find the brand and select it
//   const onPressPopularBrand = useCallback(
//     (brandName) => {
//       // Find the brand object by name
//       const brand = allBrands.find(
//         (b) => (b?.name || "").toLowerCase() === brandName.toLowerCase()
//       );

//       if (brand) {
//         // Select the brand directly
//         const id = brand?.id || brand?._id;
//         setSelectedBrandId(id);
//         onSelectBrand && onSelectBrand(brand);
//       } else {
//         // Fallback: just pass the name
//         onSelectPopularSearch && onSelectPopularSearch(brandName);
//       }
//     },
//     [allBrands, onSelectBrand, onSelectPopularSearch]
//   );

//   const onPressBrand = useCallback(
//     (brand) => {
//       const id = brand?.id || brand?._id;
//       setSelectedBrandId(id);
//       onSelectBrand && onSelectBrand(brand);
//     },
//     [onSelectBrand]
//   );

//   // ✅ Empty state when no brands match the letter
//   const EmptyState = useMemo(() => (
//     <View style={styles.emptyWrap}>
//       <Text style={styles.emptyTitle}>No brands found</Text>
//       <Text style={styles.emptySubtitle}>
//         No brands starting with "{selectedLetter}"
//       </Text>
//       <TouchableOpacity
//         style={styles.emptyBtn}
//         onPress={() => handleLetterSelect("All")}
//         activeOpacity={0.85}
//       >
//         <Text style={styles.emptyBtnText}>Show All Brands</Text>
//       </TouchableOpacity>
//     </View>
//   ), [selectedLetter, handleLetterSelect]);

//   const ListHeader = useMemo(() => {
//     return (
//       <View>
//         {/* Handle always visible */}
//         <View style={styles.handleWrap}>
//           <View style={styles.handle} />
//         </View>

//         {/* ✅ Popular Brands (not car models) */}
//         {!hideTopSearch && popularBrands.length > 0 ? (
//           <>
//             <Text style={styles.sectionTitle}>Popular Brands</Text>

//             <View style={styles.pillsWrap}>
//               {popularBrands.map((brandName, index) => (
//                 <TouchableOpacity
//                   key={`${brandName}-${index}`}
//                   onPress={() => onPressPopularBrand(brandName)}
//                   activeOpacity={0.85}
//                   style={styles.pill}
//                 >
//                   <Text style={styles.pillText}>{brandName}</Text>
//                 </TouchableOpacity>
//               ))}
//             </View>
//           </>
//         ) : null}

//         <Text
//           style={[
//             styles.sectionTitle,
//             { marginTop: hideTopSearch ? 0 : 2 },
//           ]}
//         >
//           All Brands
//         </Text>

//         {/* ✅ Letter filter row */}
//         <FlatList
//           data={letters}
//           keyExtractor={(x, idx) => `${x}-${idx}`}
//           horizontal
//           showsHorizontalScrollIndicator={false}
//           contentContainerStyle={styles.lettersRow}
//           renderItem={({ item }) => {
//             const active = item === selectedLetter;
//             return (
//               <TouchableOpacity
//                 onPress={() => handleLetterSelect(item)}
//                 activeOpacity={0.85}
//                 style={[styles.letterChip, active && styles.letterChipActive]}
//               >
//                 <Text
//                   style={[
//                     styles.letterText,
//                     active && styles.letterTextActive,
//                   ]}
//                 >
//                   {item}
//                 </Text>
//               </TouchableOpacity>
//             );
//           }}
//         />

//         {/* ✅ Show selected letter indicator */}
//         {selectedLetter !== "All" && (
//           <View style={styles.filterIndicator}>
//             <Text style={styles.filterIndicatorText}>
//               Showing brands starting with "{selectedLetter}"
//             </Text>
//             <TouchableOpacity
//               onPress={() => handleLetterSelect("All")}
//               activeOpacity={0.85}
//             >
//               <Text style={styles.clearFilterText}>Clear</Text>
//             </TouchableOpacity>
//           </View>
//         )}

//         <View style={{ height: 8 }} />
//       </View>
//     );
//   }, [
//     letters,
//     handleLetterSelect,
//     onPressPopularBrand,
//     popularBrands,
//     selectedLetter,
//     hideTopSearch,
//   ]);

//   return (
//     <Modal
//       visible={visible}
//       transparent
//       animationType="none"
//       onRequestClose={closeSheet}
//     >
//       <View style={styles.modalRoot}>
//         {/* Tap-away overlay */}
//         <Pressable style={styles.backdrop} onPress={closeSheet} />

//         {/* Sheet */}
//         <Animated.View
//           style={[
//             styles.sheet,
//             {
//               height: SHEET_HEIGHT,
//               maxHeight: SHEET_HEIGHT,
//               transform: [{ translateY }],
//             },
//           ]}
//         >
//           <SafeAreaView edges={["bottom"]} style={styles.sheetSafe}>
//             {loadingInitial ? (
//               <View style={styles.loadingWrap}>
//                 <ActivityIndicator size="small" color="#0D1210" />
//                 <Text style={styles.loadingText}>Loading brands...</Text>
//               </View>
//             ) : (
//               <FlatList
//                 data={displayedBrands}
//                 keyExtractor={(item, index) =>
//                   String(item?.id || item?._id || index)
//                 }
//                 numColumns={3}
//                 showsVerticalScrollIndicator={false}
//                 columnWrapperStyle={styles.gridRow}
//                 contentContainerStyle={styles.sheetContent}
//                 ListHeaderComponent={ListHeader}
//                 renderItem={({ item }) => (
//                   <BrandCard
//                     item={item}
//                     apiBaseUrl={apiBaseUrl}
//                     selected={(item?.id || item?._id) === selectedBrandId}
//                     onPress={onPressBrand}
//                   />
//                 )}
//                 onEndReachedThreshold={0.35}
//                 onEndReached={loadMore}
//                 ListEmptyComponent={EmptyState}
//                 ListFooterComponent={
//                   loadingMore ? (
//                     <View style={styles.footerLoading}>
//                       <ActivityIndicator size="small" color="#0D1210" />
//                     </View>
//                   ) : (
//                     <View style={{ height: 14 }} />
//                   )
//                 }
//                 // Perf tuning
//                 removeClippedSubviews
//                 initialNumToRender={18}
//                 maxToRenderPerBatch={18}
//                 windowSize={9}
//                 keyboardShouldPersistTaps="handled"
//               />
//             )}
//           </SafeAreaView>
//         </Animated.View>
//       </View>
//     </Modal>
//   );
// }

// const styles = StyleSheet.create({
//   modalRoot: { flex: 1, backgroundColor: "transparent" },
//   backdrop: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: "rgba(0,0,0,0.10)",
//   },

//   sheet: {
//     position: "absolute",
//     left: 0,
//     right: 0,
//     bottom: 0,

//     backgroundColor: "#FFFFFF",
//     borderTopLeftRadius: 28,
//     borderTopRightRadius: 28,

//     shadowColor: "#000",
//     shadowOpacity: 0.12,
//     shadowRadius: 18,
//     shadowOffset: { width: 0, height: -5 },
//     elevation: 10,

//     overflow: "hidden",
//   },
//   sheetSafe: { flex: 1 },
//   sheetContent: { paddingHorizontal: 18, paddingBottom: 10 },

//   handleWrap: { alignItems: "center", paddingTop: 10, paddingBottom: 12 },
//   handle: {
//     width: 64,
//     height: 6,
//     borderRadius: 99,
//     backgroundColor: "#C6D2CA",
//   },

//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: "700",
//     color: "#0D1210",
//     marginBottom: 12,
//   },

//   pillsWrap: { flexDirection: "row", flexWrap: "wrap", marginBottom: 10 },
//   pill: {
//     paddingHorizontal: 14,
//     paddingVertical: 10,
//     borderRadius: 14,
//     backgroundColor: "#EFF4F1",
//     marginRight: 10,
//     marginBottom: 10,
//     shadowColor: "#000",
//     shadowOpacity: 0.04,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 2 },
//     elevation: 1,
//   },
//   pillText: { fontSize: 13, fontWeight: "600", color: "#0D1210" },

//   lettersRow: { paddingBottom: 6 },
//   letterChip: {
//     width: 34,
//     height: 34,
//     borderRadius: 10,
//     backgroundColor: "#EFF4F1",
//     justifyContent: "center",
//     alignItems: "center",
//     marginRight: 8,
//   },
//   letterChipActive: {
//     backgroundColor: "#0D1210",
//   },
//   letterText: { fontSize: 12, fontWeight: "700", color: "#0D1210" },
//   letterTextActive: { color: "#FFFFFF" },

//   // ✅ Filter indicator
//   filterIndicator: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     backgroundColor: "#EFF4F1",
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     borderRadius: 8,
//     marginTop: 8,
//   },
//   filterIndicatorText: {
//     fontSize: 12,
//     color: "#55625A",
//     fontWeight: "500",
//   },
//   clearFilterText: {
//     fontSize: 12,
//     color: "#0E7A43",
//     fontWeight: "600",
//   },

//   gridRow: { justifyContent: "start", marginBottom: 12, gap:10 },

//   // Rectangle card
//   brandCard: {
//     width: "31.5%",
//     height: 86,
//     backgroundColor: "#FFFFFF",
//     borderRadius: 14,
//     paddingVertical: 10,
//     paddingHorizontal: 10,
//     alignItems: "center",
//     justifyContent: "center",

//     borderWidth: 1,
//     borderColor: "#EEF5F1",

//     shadowColor: "#000",
//     shadowOpacity: 0.05,
//     shadowRadius: 10,
//     shadowOffset: { width: 0, height: 4 },
//     elevation: 2,
//   },
//   brandCardSelected: {
//     borderColor: "#0D1210",
//     shadowOpacity: 0.08,
//     elevation: 3,
//   },
//   brandLogo: { width: 34, height: 34, marginBottom: 6 },
//   brandName: {
//     fontSize: 12,
//     fontWeight: "700",
//     color: "#0D1210",
//     textAlign: "center",
//   },

//   loadingWrap: { 
//     paddingTop: 40, 
//     paddingBottom: 18, 
//     alignItems: "center" 
//   },
//   loadingText: {
//     marginTop: 10,
//     fontSize: 13,
//     color: "#55625A",
//   },
//   footerLoading: { paddingVertical: 14, alignItems: "center" },

//   // ✅ Empty state
//   emptyWrap: {
//     paddingVertical: 40,
//     alignItems: "center",
//   },
//   emptyTitle: {
//     fontSize: 16,
//     fontWeight: "700",
//     color: "#0D1210",
//     marginBottom: 6,
//   },
//   emptySubtitle: {
//     fontSize: 13,
//     color: "#55625A",
//     marginBottom: 16,
//   },
//   emptyBtn: {
//     backgroundColor: "#0D1210",
//     paddingHorizontal: 20,
//     paddingVertical: 10,
//     borderRadius: 10,
//   },
//   emptyBtnText: {
//     color: "#FFFFFF",
//     fontSize: 13,
//     fontWeight: "600",
//   },
// });

// import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   FlatList,
//   Image,
//   Modal,
//   Animated,
//   Dimensions,
//   Pressable,
//   ActivityIndicator,
//   PanResponder, // ✅ Added PanResponder
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";

// const { height: SCREEN_H } = Dimensions.get("window");

// // ✅ ALL + A-Z
// const FALLBACK_LETTERS = [
//   "All",
//   ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)),
// ];

// // ✅ Fallback popular brands (instead of car models)
// const FALLBACK_POPULAR_BRANDS = [
//   "Toyota",
//   "Honda",
//   "Ford",
//   "BMW",
//   "Mercedes",
//   "Nissan",
//   "Hyundai",
//   "Chevrolet",
// ];

// // Fallback brands (render grid even before API is ready)
// const FALLBACK_BRANDS_LONG = Array.from({ length: 36 }).map((_, i) => {
//   const base = [
//     {
//       id: "toyota",
//       name: "Toyota",
//       image:
//         "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/Toyota_carlogo.svg/512px-Toyota_carlogo.svg.png",
//     },
//     {
//       id: "tesla",
//       name: "Tesla",
//       image:
//         "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Tesla_T_symbol.svg/512px-Tesla_T_symbol.svg.png",
//     },
//     {
//       id: "lambo",
//       name: "Lamborghini",
//       image:
//         "https://upload.wikimedia.org/wikipedia/en/thumb/d/df/Lamborghini_Logo.svg/512px-Lamborghini_Logo.svg.png",
//     },
//   ][i % 3];

//   return { ...base, id: `${base.id}-${i}` };
// });

// // Helper to support different backend response shapes
// const normalizeList = (json) =>
//   json?.data?.brands ||
//   json?.data?.items ||
//   json?.data?.data ||
//   json?.data ||
//   json?.brands ||
//   json?.items ||
//   [];

// async function fetchJson(url, signal) {
//   const res = await fetch(url, {
//     method: "GET",
//     signal,
//     headers: { "Content-Type": "application/json" },
//   });
//   const json = await res.json().catch(() => ({}));
//   if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
//   return json;
// }

// const BrandCard = React.memo(function BrandCard({
//   item,
//   selected,
//   onPress,
//   apiBaseUrl,
// }) {
//   const raw = item?.image || item?.logo || item?.logoUrl || "";
//   const uri =
//     typeof raw === "string" && raw.startsWith("http")
//       ? raw
//       : `${apiBaseUrl || ""}${raw}`;

//   return (
//     <TouchableOpacity
//       activeOpacity={0.88}
//       onPress={() => onPress(item)}
//       style={[styles.brandCard, selected && styles.brandCardSelected]}
//     >
//       <Image source={{ uri }} style={styles.brandLogo} resizeMode="contain" />
//       <Text style={styles.brandName} numberOfLines={1}>
//         {item?.name || ""}
//       </Text>
//     </TouchableOpacity>
//   );
// });

// export default function FilterBottomSheet({
//   visible,
//   onClose,
//   apiBaseUrl,
//   onSelectPopularSearch,
//   onSelectBrand,
//   hideTopSearch = false,
// }) {
//   const translateY = useRef(new Animated.Value(SCREEN_H)).current;

//   const LIMIT = 24;

//   const [letters, setLetters] = useState(FALLBACK_LETTERS);
//   const [selectedLetter, setSelectedLetter] = useState("All");

//   // ✅ Popular brands (not car models)
//   const [popularBrands, setPopularBrands] = useState([]);

//   // ✅ All brands (master list for local filtering)
//   const [allBrands, setAllBrands] = useState([]);
  
//   // ✅ Displayed brands (filtered by letter)
//   const [displayedBrands, setDisplayedBrands] = useState([]);
  
//   const [selectedBrandId, setSelectedBrandId] = useState(null);

//   // Pagination (for API-based approach)
//   const [page, setPage] = useState(1);
//   const [hasNextPage, setHasNextPage] = useState(true);

//   const [loadingInitial, setLoadingInitial] = useState(false);
//   const [loadingMore, setLoadingMore] = useState(false);

//   const abortRef = useRef(null);

//   // ✅ Slightly less than full screen; smaller if top search is hidden
//   const SHEET_HEIGHT = hideTopSearch ? SCREEN_H * 0.72 : SCREEN_H * 0.82;

//   // ✅ PAN RESPONDER IMPLEMENTATION
//   const panResponder = useRef(
//     PanResponder.create({
//       onStartShouldSetPanResponder: () => false,
//       onMoveShouldSetPanResponder: (_, gestureState) => {
//         // Capture gesture if swiping down
//         return gestureState.dy > 10;
//       },
//       onPanResponderMove: (_, gestureState) => {
//         // Only allow swiping down (positive dy)
//         if (gestureState.dy > 0) {
//           translateY.setValue(gestureState.dy);
//         }
//       },
//       onPanResponderRelease: (_, gestureState) => {
//         if (gestureState.dy > 120 || gestureState.vy > 0.5) {
//           // If swiped down far enough or fast enough, close
//           closeSheet();
//         } else {
//           // Spring back to open position
//           Animated.spring(translateY, {
//             toValue: 0,
//             useNativeDriver: true,
//             bounciness: 2,
//           }).start();
//         }
//       },
//     })
//   ).current;

//   const endpoints = useMemo(() => {
//     return {
//       // ✅ Popular brands endpoint (or fallback to regular brands)
//       popularBrands: `${apiBaseUrl}/api/brands/popular`,
//       // Optional endpoint for available letters
//       brandLetters: `${apiBaseUrl}/api/brands/letters`,
//       // ✅ Brands endpoint - supports letter filtering
//       brands: ({ letter = "All", page = 1, limit = LIMIT }) => {
//         const params = new URLSearchParams();
//         if (letter && letter !== "All") {
//           params.append("letter", letter);
//         }
//         params.append("page", page);
//         params.append("limit", limit);
//         return `${apiBaseUrl}/api/brands?${params.toString()}`;
//       },
//       // ✅ All brands (for local filtering fallback)
//       allBrands: `${apiBaseUrl}/api/brands?limit=500`,
//     };
//   }, [apiBaseUrl, LIMIT]);

//   const openSheet = useCallback(() => {
//     Animated.timing(translateY, {
//       toValue: 0,
//       duration: 220,
//       useNativeDriver: true,
//     }).start();
//   }, [translateY]);

//   const closeSheet = useCallback(() => {
//     Animated.timing(translateY, {
//       toValue: SHEET_HEIGHT + 60,
//       duration: 200,
//       useNativeDriver: true,
//     }).start(({ finished }) => {
//       if (finished) onClose && onClose();
//     });
//   }, [onClose, translateY, SHEET_HEIGHT]);

//   useEffect(() => {
//     if (visible) openSheet();
//     else translateY.setValue(SHEET_HEIGHT + 60);
//   }, [visible, openSheet, translateY, SHEET_HEIGHT]);

//   const stopPreviousRequest = () => {
//     if (abortRef.current) abortRef.current.abort();
//     abortRef.current = new AbortController();
//     return abortRef.current;
//   };

//   // ✅ Filter brands by selected letter (local filtering)
//   const filterBrandsByLetter = useCallback((brands, letter) => {
//     if (!letter || letter === "All") {
//       return brands;
//     }
    
//     const upperLetter = letter.toUpperCase();
//     return brands.filter((brand) => {
//       const name = (brand?.name || "").trim().toUpperCase();
//       return name.startsWith(upperLetter);
//     });
//   }, []);

//   // ✅ Extract available letters from brands
//   const extractAvailableLetters = useCallback((brands) => {
//     const letterSet = new Set();
    
//     brands.forEach((brand) => {
//       const name = (brand?.name || "").trim();
//       if (name.length > 0) {
//         const firstLetter = name[0].toUpperCase();
//         if (/[A-Z]/.test(firstLetter)) {
//           letterSet.add(firstLetter);
//         }
//       }
//     });

//     const sortedLetters = Array.from(letterSet).sort();
//     return ["All", ...sortedLetters];
//   }, []);

//   // ✅ Extract popular brands from the list (first 8 or marked as popular)
//   const extractPopularBrands = useCallback((brands) => {
//     // If brands have isPopular flag, use that
//     const popularOnes = brands.filter((b) => b?.isPopular);
//     if (popularOnes.length >= 4) {
//       return popularOnes.slice(0, 8).map((b) => b?.name || "");
//     }
    
//     // Otherwise, take first 8 brands
//     return brands.slice(0, 8).map((b) => b?.name || "").filter(Boolean);
//   }, []);

//   const loadInitial = useCallback(async () => {
//     const controller = stopPreviousRequest();

//     setLoadingInitial(true);
//     try {
//       // 1) ✅ Fetch all brands first (for local letter filtering)
//       let fetchedBrands = [];
      
//       try {
//         const json = await fetchJson(endpoints.allBrands, controller.signal);
//         const list = normalizeList(json);
//         fetchedBrands = Array.isArray(list) ? list : [];
//       } catch (e) {
//         console.log("Failed to fetch all brands, using fallback");
//         fetchedBrands = FALLBACK_BRANDS_LONG;
//       }

//       // Store all brands for local filtering
//       setAllBrands(fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG);

//       // 2) ✅ Extract and set available letters
//       const availableLetters = extractAvailableLetters(
//         fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG
//       );
//       setLetters(availableLetters.length > 1 ? availableLetters : FALLBACK_LETTERS);

//       // 3) ✅ Set popular brands (brand names, not car models)
//       if (!hideTopSearch) {
//         try {
//           // Try to fetch popular brands from API
//           const popularJson = await fetchJson(
//             endpoints.popularBrands,
//             controller.signal
//           );
//           const popularList = normalizeList(popularJson);
          
//           if (Array.isArray(popularList) && popularList.length) {
//             // Extract brand names
//             const brandNames = popularList
//               .map((b) => b?.name || "")
//               .filter(Boolean)
//               .slice(0, 8);
            
//             setPopularBrands(brandNames.length ? brandNames : FALLBACK_POPULAR_BRANDS);
//           } else {
//             // Extract from fetched brands
//             const extracted = extractPopularBrands(fetchedBrands);
//             setPopularBrands(extracted.length ? extracted : FALLBACK_POPULAR_BRANDS);
//           }
//         } catch (e) {
//           // Fallback: extract from fetched brands
//           const extracted = extractPopularBrands(fetchedBrands);
//           setPopularBrands(extracted.length ? extracted : FALLBACK_POPULAR_BRANDS);
//         }
//       }

//       // 4) ✅ Set displayed brands (all by default)
//       const brandsToDisplay = fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG;
//       setDisplayedBrands(brandsToDisplay);
//       setSelectedLetter("All");

//       // For pagination (if using API-based filtering)
//       setPage(1);
//       setHasNextPage(fetchedBrands.length >= LIMIT);

//     } catch (e) {
//       console.error("Load initial error:", e);
//       setAllBrands(FALLBACK_BRANDS_LONG);
//       setDisplayedBrands(FALLBACK_BRANDS_LONG);
//       setPopularBrands(FALLBACK_POPULAR_BRANDS);
//       setLetters(FALLBACK_LETTERS);
//       setHasNextPage(false);
//     } finally {
//       setLoadingInitial(false);
//     }
//   }, [
//     LIMIT,
//     endpoints,
//     hideTopSearch,
//     extractAvailableLetters,
//     extractPopularBrands,
//   ]);

//   useEffect(() => {
//     if (visible) loadInitial();
//     return () => {
//       if (abortRef.current) abortRef.current.abort();
//     };
//   }, [visible, loadInitial]);

//   // ✅ Handle letter selection - filter locally
//   const handleLetterSelect = useCallback(
//     (letter) => {
//       setSelectedLetter(letter);
      
//       // Filter brands locally
//       const filtered = filterBrandsByLetter(allBrands, letter);
//       setDisplayedBrands(filtered);
      
//       // Reset pagination
//       setPage(1);
//       setHasNextPage(false); // Local filtering doesn't need pagination
//     },
//     [allBrands, filterBrandsByLetter]
//   );

//   // ✅ Alternative: API-based letter filtering (if backend supports it)
//   const loadBrandsByLetterFromAPI = useCallback(
//     async (letter) => {
//       setSelectedLetter(letter);

//       const controller = stopPreviousRequest();
//       setLoadingInitial(true);

//       try {
//         setPage(1);
//         setHasNextPage(true);

//         const json = await fetchJson(
//           endpoints.brands({ letter, page: 1, limit: LIMIT }),
//           controller.signal
//         );

//         const list = normalizeList(json);
//         const arr = Array.isArray(list) ? list : [];
        
//         // ✅ If API doesn't filter, do it locally
//         const filtered = letter === "All" 
//           ? arr 
//           : arr.filter((b) => (b?.name || "").toUpperCase().startsWith(letter.toUpperCase()));
        
//         setDisplayedBrands(filtered.length ? filtered : []);

//         const metaHasNext = json?.meta?.hasNextPage;
//         setHasNextPage(
//           typeof metaHasNext === "boolean" ? metaHasNext : arr.length === LIMIT
//         );
//       } catch (e) {
//         // Fallback to local filtering
//         const filtered = filterBrandsByLetter(allBrands, letter);
//         setDisplayedBrands(filtered);
//         setHasNextPage(false);
//       } finally {
//         setLoadingInitial(false);
//       }
//     },
//     [LIMIT, endpoints, allBrands, filterBrandsByLetter]
//   );

//   const loadMore = useCallback(async () => {
//     // ✅ Skip if using local filtering (all brands already loaded)
//     if (loadingInitial || loadingMore || !hasNextPage) return;
//     if (allBrands.length > 0 && selectedLetter !== "All") return; // Local filtering

//     setLoadingMore(true);
//     const controller = stopPreviousRequest();

//     try {
//       const nextPage = page + 1;

//       const json = await fetchJson(
//         endpoints.brands({ letter: selectedLetter, page: nextPage, limit: LIMIT }),
//         controller.signal
//       );

//       const list = normalizeList(json);
//       const arr = Array.isArray(list) ? list : [];

//       if (!arr.length) {
//         setHasNextPage(false);
//         return;
//       }

//       // Filter if needed
//       const filtered = selectedLetter === "All"
//         ? arr
//         : arr.filter((b) => (b?.name || "").toUpperCase().startsWith(selectedLetter.toUpperCase()));

//       setDisplayedBrands((prev) => {
//         const seen = new Set(prev.map((x) => x?.id || x?._id));
//         const next = filtered.filter((x) => {
//           const key = x?.id || x?._id;
//           if (!key) return true;
//           if (seen.has(key)) return false;
//           seen.add(key);
//           return true;
//         });
//         return [...prev, ...next];
//       });

//       // Also update allBrands for local filtering
//       setAllBrands((prev) => {
//         const seen = new Set(prev.map((x) => x?.id || x?._id));
//         const next = arr.filter((x) => {
//           const key = x?.id || x?._id;
//           if (!key) return true;
//           if (seen.has(key)) return false;
//           seen.add(key);
//           return true;
//         });
//         return [...prev, ...next];
//       });

//       setPage(nextPage);

//       const metaHasNext = json?.meta?.hasNextPage;
//       setHasNextPage(
//         typeof metaHasNext === "boolean" ? metaHasNext : arr.length === LIMIT
//       );
//     } catch (e) {
//       setHasNextPage(false);
//     } finally {
//       setLoadingMore(false);
//     }
//   }, [
//     LIMIT,
//     endpoints,
//     hasNextPage,
//     loadingInitial,
//     loadingMore,
//     page,
//     selectedLetter,
//     allBrands,
//   ]);

//   // ✅ Handle popular brand tap - find the brand and select it
//   const onPressPopularBrand = useCallback(
//     (brandName) => {
//       // Find the brand object by name
//       const brand = allBrands.find(
//         (b) => (b?.name || "").toLowerCase() === brandName.toLowerCase()
//       );

//       if (brand) {
//         // Select the brand directly
//         const id = brand?.id || brand?._id;
//         setSelectedBrandId(id);
//         onSelectBrand && onSelectBrand(brand);
//       } else {
//         // Fallback: just pass the name
//         onSelectPopularSearch && onSelectPopularSearch(brandName);
//       }
//     },
//     [allBrands, onSelectBrand, onSelectPopularSearch]
//   );

//   const onPressBrand = useCallback(
//     (brand) => {
//       const id = brand?.id || brand?._id;
//       setSelectedBrandId(id);
//       onSelectBrand && onSelectBrand(brand);
//     },
//     [onSelectBrand]
//   );

//   // ✅ Empty state when no brands match the letter
//   const EmptyState = useMemo(() => (
//     <View style={styles.emptyWrap}>
//       <Text style={styles.emptyTitle}>No brands found</Text>
//       <Text style={styles.emptySubtitle}>
//         No brands starting with "{selectedLetter}"
//       </Text>
//       <TouchableOpacity
//         style={styles.emptyBtn}
//         onPress={() => handleLetterSelect("All")}
//         activeOpacity={0.85}
//       >
//         <Text style={styles.emptyBtnText}>Show All Brands</Text>
//       </TouchableOpacity>
//     </View>
//   ), [selectedLetter, handleLetterSelect]);

//   const ListHeader = useMemo(() => {
//     return (
//       <View>
//         {/* Handle always visible */}
//         <View style={styles.handleWrap}>
//           <View style={styles.handle} />
//         </View>

//         {/* ✅ Popular Brands (not car models) */}
//         {!hideTopSearch && popularBrands.length > 0 ? (
//           <>
//             <Text style={styles.sectionTitle}>Popular Brands</Text>

//             <View style={styles.pillsWrap}>
//               {popularBrands.map((brandName, index) => (
//                 <TouchableOpacity
//                   key={`${brandName}-${index}`}
//                   onPress={() => onPressPopularBrand(brandName)}
//                   activeOpacity={0.85}
//                   style={styles.pill}
//                 >
//                   <Text style={styles.pillText}>{brandName}</Text>
//                 </TouchableOpacity>
//               ))}
//             </View>
//           </>
//         ) : null}

//         <Text
//           style={[
//             styles.sectionTitle,
//             { marginTop: hideTopSearch ? 0 : 2 },
//           ]}
//         >
//           All Brands
//         </Text>

//         {/* ✅ Letter filter row */}
//         <FlatList
//           data={letters}
//           keyExtractor={(x, idx) => `${x}-${idx}`}
//           horizontal
//           showsHorizontalScrollIndicator={false}
//           contentContainerStyle={styles.lettersRow}
//           renderItem={({ item }) => {
//             const active = item === selectedLetter;
//             return (
//               <TouchableOpacity
//                 onPress={() => handleLetterSelect(item)}
//                 activeOpacity={0.85}
//                 style={[styles.letterChip, active && styles.letterChipActive]}
//               >
//                 <Text
//                   style={[
//                     styles.letterText,
//                     active && styles.letterTextActive,
//                   ]}
//                 >
//                   {item}
//                 </Text>
//               </TouchableOpacity>
//             );
//           }}
//         />

//         {/* ✅ Show selected letter indicator */}
//         {selectedLetter !== "All" && (
//           <View style={styles.filterIndicator}>
//             <Text style={styles.filterIndicatorText}>
//               Showing brands starting with "{selectedLetter}"
//             </Text>
//             <TouchableOpacity
//               onPress={() => handleLetterSelect("All")}
//               activeOpacity={0.85}
//             >
//               <Text style={styles.clearFilterText}>Clear</Text>
//             </TouchableOpacity>
//           </View>
//         )}

//         <View style={{ height: 8 }} />
//       </View>
//     );
//   }, [
//     letters,
//     handleLetterSelect,
//     onPressPopularBrand,
//     popularBrands,
//     selectedLetter,
//     hideTopSearch,
//   ]);

//   return (
//     <Modal
//       visible={visible}
//       transparent
//       animationType="none"
//       onRequestClose={closeSheet}
//     >
//       <View style={styles.modalRoot}>
//         {/* Tap-away overlay */}
//         <Pressable style={styles.backdrop} onPress={closeSheet} />

//         {/* Sheet */}
//         <Animated.View
//           {...panResponder.panHandlers} // ✅ Attached Swipe Handlers
//           style={[
//             styles.sheet,
//             {
//               height: SHEET_HEIGHT,
//               maxHeight: SHEET_HEIGHT,
//               transform: [{ translateY }],
//             },
//           ]}
//         >
//           <SafeAreaView edges={["bottom"]} style={styles.sheetSafe}>
//             {loadingInitial ? (
//               <View style={styles.loadingWrap}>
//                 <ActivityIndicator size="small" color="#0D1210" />
//                 <Text style={styles.loadingText}>Loading brands...</Text>
//               </View>
//             ) : (
//               <FlatList
//                 data={displayedBrands}
//                 keyExtractor={(item, index) =>
//                   String(item?.id || item?._id || index)
//                 }
//                 numColumns={3}
//                 showsVerticalScrollIndicator={false}
//                 columnWrapperStyle={styles.gridRow}
//                 contentContainerStyle={styles.sheetContent}
//                 ListHeaderComponent={ListHeader}
//                 renderItem={({ item }) => (
//                   <BrandCard
//                     item={item}
//                     apiBaseUrl={apiBaseUrl}
//                     selected={(item?.id || item?._id) === selectedBrandId}
//                     onPress={onPressBrand}
//                   />
//                 )}
//                 onEndReachedThreshold={0.35}
//                 onEndReached={loadMore}
//                 ListEmptyComponent={EmptyState}
//                 ListFooterComponent={
//                   loadingMore ? (
//                     <View style={styles.footerLoading}>
//                       <ActivityIndicator size="small" color="#0D1210" />
//                     </View>
//                   ) : (
//                     <View style={{ height: 14 }} />
//                   )
//                 }
//                 // Perf tuning
//                 removeClippedSubviews
//                 initialNumToRender={18}
//                 maxToRenderPerBatch={18}
//                 windowSize={9}
//                 keyboardShouldPersistTaps="handled"
//               />
//             )}
//           </SafeAreaView>
//         </Animated.View>
//       </View>
//     </Modal>
//   );
// }

// const styles = StyleSheet.create({
//   modalRoot: { flex: 1, backgroundColor: "transparent" },
//   backdrop: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: "rgba(0,0,0,0.10)",
//   },

//   sheet: {
//     position: "absolute",
//     left: 0,
//     right: 0,
//     bottom: 0,

//     backgroundColor: "#FFFFFF",
//     borderTopLeftRadius: 28,
//     borderTopRightRadius: 28,

//     shadowColor: "#000",
//     shadowOpacity: 0.12,
//     shadowRadius: 18,
//     shadowOffset: { width: 0, height: -5 },
//     elevation: 10,

//     overflow: "hidden",
//   },
//   sheetSafe: { flex: 1 },
//   sheetContent: { paddingHorizontal: 18, paddingBottom: 10 },

//   handleWrap: { alignItems: "center", paddingTop: 10, paddingBottom: 12 },
//   handle: {
//     width: 64,
//     height: 6,
//     borderRadius: 99,
//     backgroundColor: "#C6D2CA",
//   },

//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: "700",
//     color: "#0D1210",
//     marginBottom: 12,
//   },

//   pillsWrap: { flexDirection: "row", flexWrap: "wrap", marginBottom: 10 },
//   pill: {
//     paddingHorizontal: 14,
//     paddingVertical: 10,
//     borderRadius: 14,
//     backgroundColor: "#EFF4F1",
//     marginRight: 10,
//     marginBottom: 10,
//     shadowColor: "#000",
//     shadowOpacity: 0.04,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 2 },
//     elevation: 1,
//   },
//   pillText: { fontSize: 13, fontWeight: "600", color: "#0D1210" },

//   lettersRow: { paddingBottom: 6 },
//   letterChip: {
//     width: 34,
//     height: 34,
//     borderRadius: 10,
//     backgroundColor: "#EFF4F1",
//     justifyContent: "center",
//     alignItems: "center",
//     marginRight: 8,
//   },
//   letterChipActive: {
//     backgroundColor: "#0D1210",
//   },
//   letterText: { fontSize: 12, fontWeight: "700", color: "#0D1210" },
//   letterTextActive: { color: "#FFFFFF" },

//   // ✅ Filter indicator
//   filterIndicator: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     backgroundColor: "#EFF4F1",
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     borderRadius: 8,
//     marginTop: 8,
//   },
//   filterIndicatorText: {
//     fontSize: 12,
//     color: "#55625A",
//     fontWeight: "500",
//   },
//   clearFilterText: {
//     fontSize: 12,
//     color: "#0E7A43",
//     fontWeight: "600",
//   },

//   gridRow: { justifyContent: "start", marginBottom: 12, gap:10 },

//   // Rectangle card
//   brandCard: {
//     width: "31.5%",
//     height: 86,
//     backgroundColor: "#FFFFFF",
//     borderRadius: 14,
//     paddingVertical: 10,
//     paddingHorizontal: 10,
//     alignItems: "center",
//     justifyContent: "center",

//     borderWidth: 1,
//     borderColor: "#EEF5F1",

//     shadowColor: "#000",
//     shadowOpacity: 0.05,
//     shadowRadius: 10,
//     shadowOffset: { width: 0, height: 4 },
//     elevation: 2,
//   },
//   brandCardSelected: {
//     borderColor: "#0D1210",
//     shadowOpacity: 0.08,
//     elevation: 3,
//   },
//   brandLogo: { width: 34, height: 34, marginBottom: 6 },
//   brandName: {
//     fontSize: 12,
//     fontWeight: "700",
//     color: "#0D1210",
//     textAlign: "center",
//   },

//   loadingWrap: { 
//     paddingTop: 40, 
//     paddingBottom: 18, 
//     alignItems: "center" 
//   },
//   loadingText: {
//     marginTop: 10,
//     fontSize: 13,
//     color: "#55625A",
//   },
//   footerLoading: { paddingVertical: 14, alignItems: "center" },

//   // ✅ Empty state
//   emptyWrap: {
//     paddingVertical: 40,
//     alignItems: "center",
//   },
//   emptyTitle: {
//     fontSize: 16,
//     fontWeight: "700",
//     color: "#0D1210",
//     marginBottom: 6,
//   },
//   emptySubtitle: {
//     fontSize: 13,
//     color: "#55625A",
//     marginBottom: 16,
//   },
//   emptyBtn: {
//     backgroundColor: "#0D1210",
//     paddingHorizontal: 20,
//     paddingVertical: 10,
//     borderRadius: 10,
//   },
//   emptyBtnText: {
//     color: "#FFFFFF",
//     fontSize: 13,
//     fontWeight: "600",
//   },
// });


// import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   FlatList,
//   Image,
//   Modal,
//   Animated,
//   Dimensions,
//   Pressable,
//   ActivityIndicator,
//   PanResponder, 
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";

// const { height: SCREEN_H } = Dimensions.get("window");

// // ✅ ALL + A-Z
// const FALLBACK_LETTERS = [
//   "All",
//   ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)),
// ];

// const FALLBACK_POPULAR_BRANDS = [
//   "Toyota", "Honda", "Ford", "BMW", "Mercedes", "Nissan", "Hyundai", "Chevrolet",
// ];

// const FALLBACK_BRANDS_LONG = Array.from({ length: 36 }).map((_, i) => {
//   const base = [
//     { id: "toyota", name: "Toyota", image: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/Toyota_carlogo.svg/512px-Toyota_carlogo.svg.png" },
//     { id: "tesla", name: "Tesla", image: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Tesla_T_symbol.svg/512px-Tesla_T_symbol.svg.png" },
//     { id: "lambo", name: "Lamborghini", image: "https://upload.wikimedia.org/wikipedia/en/thumb/d/df/Lamborghini_Logo.svg/512px-Lamborghini_Logo.svg.png" },
//   ][i % 3];
//   return { ...base, id: `${base.id}-${i}` };
// });

// const normalizeList = (json) =>
//   json?.data?.brands || json?.data?.items || json?.data?.data || json?.data || json?.brands || json?.items || [];

// async function fetchJson(url, signal) {
//   const res = await fetch(url, { method: "GET", signal, headers: { "Content-Type": "application/json" } });
//   const json = await res.json().catch(() => ({}));
//   if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
//   return json;
// }

// const BrandCard = React.memo(function BrandCard({ item, selected, onPress, apiBaseUrl }) {
//   const raw = item?.image || item?.logo || item?.logoUrl || "";
//   const uri = typeof raw === "string" && raw.startsWith("http") ? raw : `${apiBaseUrl || ""}${raw}`;
//   return (
//     <TouchableOpacity activeOpacity={0.88} onPress={() => onPress(item)} style={[styles.brandCard, selected && styles.brandCardSelected]}>
//       <Image source={{ uri }} style={styles.brandLogo} resizeMode="contain" />
//       <Text style={styles.brandName} numberOfLines={1}>{item?.name || ""}</Text>
//     </TouchableOpacity>
//   );
// });

// export default function FilterBottomSheet({ visible, onClose, apiBaseUrl, onSelectPopularSearch, onSelectBrand, hideTopSearch = false }) {
//   const translateY = useRef(new Animated.Value(SCREEN_H)).current;
//   const scrollOffset = useRef(0); // Tracks if list is at top

//   const LIMIT = 24;
//   const [letters, setLetters] = useState(FALLBACK_LETTERS);
//   const [selectedLetter, setSelectedLetter] = useState("All");
//   const [popularBrands, setPopularBrands] = useState([]);
//   const [allBrands, setAllBrands] = useState([]);
//   const [displayedBrands, setDisplayedBrands] = useState([]);
//   const [selectedBrandId, setSelectedBrandId] = useState(null);
//   const [page, setPage] = useState(1);
//   const [hasNextPage, setHasNextPage] = useState(true);
//   const [loadingInitial, setLoadingInitial] = useState(false);
//   const [loadingMore, setLoadingMore] = useState(false);
//   const abortRef = useRef(null);

//   const SHEET_HEIGHT = hideTopSearch ? SCREEN_H * 0.72 : SCREEN_H * 0.82;

//   // ✅ PERFECTED SWIPE DOWN LOGIC
//   const panResponder = useRef(
//     PanResponder.create({
//       onStartShouldSetPanResponder: () => false,
//       // Use Capture to detect the swipe before the list or buttons get it
//       onMoveShouldSetPanResponderCapture: (_, gestureState) => {
//         // If the user moves their finger down (dy > 10) AND list is at the very top
//         const isSwipingDown = gestureState.dy > 10;
//         const isAtTop = scrollOffset.current <= 0;
//         return isSwipingDown && isAtTop;
//       },
//       onPanResponderMove: (_, gestureState) => {
//         if (gestureState.dy > 0) {
//           translateY.setValue(gestureState.dy);
//         }
//       },
//       onPanResponderRelease: (_, gestureState) => {
//         if (gestureState.dy > 120 || gestureState.vy > 0.5) {
//           closeSheet();
//         } else {
//           Animated.spring(translateY, {
//             toValue: 0,
//             useNativeDriver: true,
//             friction: 8,
//           }).start();
//         }
//       },
//     })
//   ).current;

//   const endpoints = useMemo(() => ({
//     popularBrands: `${apiBaseUrl}/api/brands/popular`,
//     brandLetters: `${apiBaseUrl}/api/brands/letters`,
//     brands: ({ letter = "All", page = 1, limit = LIMIT }) => {
//       const params = new URLSearchParams();
//       if (letter && letter !== "All") params.append("letter", letter);
//       params.append("page", page);
//       params.append("limit", limit);
//       return `${apiBaseUrl}/api/brands?${params.toString()}`;
//     },
//     allBrands: `${apiBaseUrl}/api/brands?limit=500`,
//   }), [apiBaseUrl, LIMIT]);

//   const openSheet = useCallback(() => {
//     Animated.timing(translateY, { toValue: 0, duration: 250, useNativeDriver: true }).start();
//   }, [translateY]);

//   const closeSheet = useCallback(() => {
//     Animated.timing(translateY, { toValue: SCREEN_H, duration: 200, useNativeDriver: true }).start(({ finished }) => {
//       if (finished) onClose && onClose();
//     });
//   }, [onClose, translateY]);

//   useEffect(() => {
//     if (visible) openSheet();
//     else translateY.setValue(SCREEN_H);
//   }, [visible, openSheet, translateY]);

//   const stopPreviousRequest = () => {
//     if (abortRef.current) abortRef.current.abort();
//     abortRef.current = new AbortController();
//     return abortRef.current;
//   };

//   const filterBrandsByLetter = (brands, letter) => {
//     if (!letter || letter === "All") return brands;
//     const upperLetter = letter.toUpperCase();
//     return brands.filter((brand) => (brand?.name || "").trim().toUpperCase().startsWith(upperLetter));
//   };

//   const loadInitial = useCallback(async () => {
//     const controller = stopPreviousRequest();
//     setLoadingInitial(true);
//     try {
//       let fetchedBrands = [];
//       try {
//         const json = await fetchJson(endpoints.allBrands, controller.signal);
//         fetchedBrands = normalizeList(json);
//       } catch (e) { fetchedBrands = FALLBACK_BRANDS_LONG; }
//       setAllBrands(fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG);
//       const brandsToDisplay = fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG;
//       setDisplayedBrands(brandsToDisplay);
//       setPage(1);
//       setHasNextPage(fetchedBrands.length >= LIMIT);
//     } catch (e) {
//       setAllBrands(FALLBACK_BRANDS_LONG);
//       setDisplayedBrands(FALLBACK_BRANDS_LONG);
//     } finally { setLoadingInitial(false); }
//   }, [LIMIT, endpoints]);

//   useEffect(() => { if (visible) loadInitial(); }, [visible, loadInitial]);

//   const handleLetterSelect = (letter) => {
//     setSelectedLetter(letter);
//     setDisplayedBrands(filterBrandsByLetter(allBrands, letter));
//   };

//   const renderBrandCard = ({ item }) => (
//     <BrandCard
//       item={item}
//       apiBaseUrl={apiBaseUrl}
//       selected={(item?.id || item?._id) === selectedBrandId}
//       onPress={(brand) => {
//         setSelectedBrandId(brand.id || brand._id);
//         onSelectBrand && onSelectBrand(brand);
//       }}
//     />
//   );

//   const ListHeader = useMemo(() => (
//     <View>
//       <View style={styles.handleWrap}><View style={styles.handle} /></View>
//       {!hideTopSearch && <Text style={styles.sectionTitle}>Popular Brands</Text>}
//       <Text style={styles.sectionTitle}>All Brands</Text>
//       <FlatList
//         data={letters}
//         horizontal
//         showsHorizontalScrollIndicator={false}
//         keyExtractor={(x) => x}
//         renderItem={({ item }) => (
//           <TouchableOpacity onPress={() => handleLetterSelect(item)} style={[styles.letterChip, selectedLetter === item && styles.letterChipActive]}>
//             <Text style={[styles.letterText, selectedLetter === item && styles.letterTextActive]}>{item}</Text>
//           </TouchableOpacity>
//         )}
//       />
//     </View>
//   ), [letters, selectedLetter, hideTopSearch]);

//   return (
//     <Modal visible={visible} transparent animationType="none" onRequestClose={closeSheet}>
//       <View style={styles.modalRoot}>
//         <Pressable style={styles.backdrop} onPress={closeSheet} />
//         <Animated.View
//           {...panResponder.panHandlers} // Handlers on the main container
//           style={[
//             styles.sheet,
//             {
//               height: SHEET_HEIGHT,
//               maxHeight: SHEET_HEIGHT,
//               transform: [{ translateY }],
//             },
//           ]}
//         >
//           <SafeAreaView edges={["bottom"]} style={styles.sheetSafe}>
//             {loadingInitial ? (
//               <ActivityIndicator style={{ marginTop: 50 }} color="#0D1210" />
//             ) : (
//               <FlatList
//                 data={displayedBrands}
//                 keyExtractor={(item, index) => String(item?.id || item?._id || index)}
//                 numColumns={3}
//                 columnWrapperStyle={styles.gridRow}
//                 contentContainerStyle={styles.sheetContent}
//                 ListHeaderComponent={ListHeader}
//                 renderItem={renderBrandCard}
//                 onScroll={(e) => {
//                   scrollOffset.current = e.nativeEvent.contentOffset.y;
//                 }}
//                 scrollEventThrottle={16}
//                 keyboardShouldPersistTaps="handled"
//               />
//             )}
//           </SafeAreaView>
//         </Animated.View>
//       </View>
//     </Modal>
//   );
// }

// const styles = StyleSheet.create({
//   modalRoot: { flex: 1, backgroundColor: "transparent" },
//   backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.20)" },
//   sheet: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 20, elevation: 20, overflow: "hidden" },
//   sheetSafe: { flex: 1 },
//   sheetContent: { paddingHorizontal: 18, paddingBottom: 30 },
//   handleWrap: { alignItems: "center", paddingTop: 10, paddingBottom: 15 },
//   handle: { width: 60, height: 5, borderRadius: 10, backgroundColor: "#C6D2CA" },
//   sectionTitle: { fontSize: 16, fontWeight: "700", color: "#0D1210", marginBottom: 12 },
//   letterChip: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#EFF4F1", justifyContent: "center", alignItems: "center", marginRight: 8, marginBottom: 15 },
//   letterChipActive: { backgroundColor: "#0D1210" },
//   letterText: { fontSize: 12, fontWeight: "700", color: "#0D1210" },
//   letterTextActive: { color: "#FFFFFF" },
//   gridRow: { justifyContent: "start", marginBottom: 12, gap: 10 },
//   brandCard: { width: "31.3%", height: 86, backgroundColor: "#FFFFFF", borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#EEF5F1", elevation: 2 },
//   brandCardSelected: { borderColor: "#0D1210" },
//   brandLogo: { width: 34, height: 34, marginBottom: 6 },
//   brandName: { fontSize: 12, fontWeight: "700", color: "#0D1210", textAlign: "center" },
// });

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Modal,
  Animated,
  Dimensions,
  Pressable,
  ActivityIndicator,
  PanResponder, 
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { height: SCREEN_H } = Dimensions.get("window");

// ✅ ALL + A-Z
const FALLBACK_LETTERS = [
  "All",
  ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)),
];

// ✅ Fallback popular brands (instead of car models)
const FALLBACK_POPULAR_BRANDS = [
  "Toyota",
  "Honda",
  "Ford",
  "BMW",
  "Mercedes",
  "Nissan",
  "Hyundai",
  "Chevrolet",
];

// Fallback brands (render grid even before API is ready)
const FALLBACK_BRANDS_LONG = Array.from({ length: 36 }).map((_, i) => {
  const base = [
    {
      id: "toyota",
      name: "Toyota",
      image:
        "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/Toyota_carlogo.svg/512px-Toyota_carlogo.svg.png",
    },
    {
      id: "tesla",
      name: "Tesla",
      image:
        "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Tesla_T_symbol.svg/512px-Tesla_T_symbol.svg.png",
    },
    {
      id: "lambo",
      name: "Lamborghini",
      image:
        "https://upload.wikimedia.org/wikipedia/en/thumb/d/df/Lamborghini_Logo.svg/512px-Lamborghini_Logo.svg.png",
    },
  ][i % 3];

  return { ...base, id: `${base.id}-${i}` };
});

// Helper to support different backend response shapes
const normalizeList = (json) =>
  json?.data?.brands ||
  json?.data?.items ||
  json?.data?.data ||
  json?.data ||
  json?.brands ||
  json?.items ||
  [];

async function fetchJson(url, signal) {
  const res = await fetch(url, {
    method: "GET",
    signal,
    headers: { "Content-Type": "application/json" },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
  return json;
}

const BrandCard = React.memo(function BrandCard({
  item,
  selected,
  onPress,
  apiBaseUrl,
}) {
  const raw = item?.image || item?.logo || item?.logoUrl || "";
  const uri =
    typeof raw === "string" && raw.startsWith("http")
      ? raw
      : `${apiBaseUrl || ""}${raw}`;

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={() => onPress(item)}
      style={[styles.brandCard, selected && styles.brandCardSelected]}
    >
      <Image source={{ uri }} style={styles.brandLogo} resizeMode="contain" />
      <Text style={styles.brandName} numberOfLines={1}>
        {item?.name || ""}
      </Text>
    </TouchableOpacity>
  );
});

export default function FilterBottomSheet({
  visible,
  onClose,
  apiBaseUrl,
  onSelectPopularSearch,
  onSelectBrand,
  hideTopSearch = false,
}) {
  const translateY = useRef(new Animated.Value(SCREEN_H)).current;
  const scrollOffset = useRef(0); // ✅ Added to track if list is at top

  const LIMIT = 24;

  const [letters, setLetters] = useState(FALLBACK_LETTERS);
  const [selectedLetter, setSelectedLetter] = useState("All");

  // ✅ Popular brands (not car models)
  const [popularBrands, setPopularBrands] = useState([]);

  // ✅ All brands (master list for local filtering)
  const [allBrands, setAllBrands] = useState([]);
  
  // ✅ Displayed brands (filtered by letter)
  const [displayedBrands, setDisplayedBrands] = useState([]);
  
  const [selectedBrandId, setSelectedBrandId] = useState(null);

  // Pagination (for API-based approach)
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(true);

  const [loadingInitial, setLoadingInitial] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const abortRef = useRef(null);

  // ✅ Slightly less than full screen; smaller if top search is hidden
  const SHEET_HEIGHT = hideTopSearch ? SCREEN_H * 0.72 : SCREEN_H * 0.82;

  // ✅ IMPROVED PAN RESPONDER (Works anywhere on the sheet)
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // If swiping down (dy > 0) AND the list is at the very top, capture the move
        return gestureState.dy > 5 && scrollOffset.current <= 0;
      },
      // ✅ Added Capture to override card clicks when swiping
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        return gestureState.dy > 5 && scrollOffset.current <= 0;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 120 || gestureState.vy > 0.5) {
          closeSheet();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 2,
          }).start();
        }
      },
    })
  ).current;

  const endpoints = useMemo(() => {
    return {
      popularBrands: `${apiBaseUrl}/api/brands/popular`,
      brandLetters: `${apiBaseUrl}/api/brands/letters`,
      brands: ({ letter = "All", page = 1, limit = LIMIT }) => {
        const params = new URLSearchParams();
        if (letter && letter !== "All") {
          params.append("letter", letter);
        }
        params.append("page", page);
        params.append("limit", limit);
        return `${apiBaseUrl}/api/brands?${params.toString()}`;
      },
      allBrands: `${apiBaseUrl}/api/brands?limit=500`,
    };
  }, [apiBaseUrl, LIMIT]);

  const openSheet = useCallback(() => {
    Animated.timing(translateY, {
      toValue: 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [translateY]);

  const closeSheet = useCallback(() => {
    Animated.timing(translateY, {
      toValue: SHEET_HEIGHT + 60,
      duration: 200,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onClose && onClose();
    });
  }, [onClose, translateY, SHEET_HEIGHT]);

  useEffect(() => {
    if (visible) openSheet();
    else translateY.setValue(SHEET_HEIGHT + 60);
  }, [visible, openSheet, translateY, SHEET_HEIGHT]);

  const stopPreviousRequest = () => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();
    return abortRef.current;
  };

  const filterBrandsByLetter = useCallback((brands, letter) => {
    if (!letter || letter === "All") {
      return brands;
    }
    
    const upperLetter = letter.toUpperCase();
    return brands.filter((brand) => {
      const name = (brand?.name || "").trim().toUpperCase();
      return name.startsWith(upperLetter);
    });
  }, []);

  const extractAvailableLetters = useCallback((brands) => {
    const letterSet = new Set();
    
    brands.forEach((brand) => {
      const name = (brand?.name || "").trim();
      if (name.length > 0) {
        const firstLetter = name[0].toUpperCase();
        if (/[A-Z]/.test(firstLetter)) {
          letterSet.add(firstLetter);
        }
      }
    });

    const sortedLetters = Array.from(letterSet).sort();
    return ["All", ...sortedLetters];
  }, []);

  const extractPopularBrands = useCallback((brands) => {
    const popularOnes = brands.filter((b) => b?.isPopular);
    if (popularOnes.length >= 4) {
      return popularOnes.slice(0, 8).map((b) => b?.name || "");
    }
    return brands.slice(0, 8).map((b) => b?.name || "").filter(Boolean);
  }, []);

  const loadInitial = useCallback(async () => {
    const controller = stopPreviousRequest();

    setLoadingInitial(true);
    try {
      let fetchedBrands = [];
      try {
        const json = await fetchJson(endpoints.allBrands, controller.signal);
        const list = normalizeList(json);
        fetchedBrands = Array.isArray(list) ? list : [];
      } catch (e) {
        fetchedBrands = FALLBACK_BRANDS_LONG;
      }

      setAllBrands(fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG);

      const availableLetters = extractAvailableLetters(
        fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG
      );
      setLetters(availableLetters.length > 1 ? availableLetters : FALLBACK_LETTERS);

      if (!hideTopSearch) {
        try {
          const popularJson = await fetchJson(endpoints.popularBrands, controller.signal);
          const popularList = normalizeList(popularJson);
          if (Array.isArray(popularList) && popularList.length) {
            const brandNames = popularList.map((b) => b?.name || "").filter(Boolean).slice(0, 8);
            setPopularBrands(brandNames.length ? brandNames : FALLBACK_POPULAR_BRANDS);
          } else {
            const extracted = extractPopularBrands(fetchedBrands);
            setPopularBrands(extracted.length ? extracted : FALLBACK_POPULAR_BRANDS);
          }
        } catch (e) {
          const extracted = extractPopularBrands(fetchedBrands);
          setPopularBrands(extracted.length ? extracted : FALLBACK_POPULAR_BRANDS);
        }
      }

      const brandsToDisplay = fetchedBrands.length ? fetchedBrands : FALLBACK_BRANDS_LONG;
      setDisplayedBrands(brandsToDisplay);
      setSelectedLetter("All");
      setPage(1);
      setHasNextPage(fetchedBrands.length >= LIMIT);

    } catch (e) {
      setAllBrands(FALLBACK_BRANDS_LONG);
      setDisplayedBrands(FALLBACK_BRANDS_LONG);
      setPopularBrands(FALLBACK_POPULAR_BRANDS);
      setLetters(FALLBACK_LETTERS);
      setHasNextPage(false);
    } finally {
      setLoadingInitial(false);
    }
  }, [LIMIT, endpoints, hideTopSearch, extractAvailableLetters, extractPopularBrands]);

  useEffect(() => {
    if (visible) loadInitial();
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [visible, loadInitial]);

  const handleLetterSelect = useCallback((letter) => {
    setSelectedLetter(letter);
    const filtered = filterBrandsByLetter(allBrands, letter);
    setDisplayedBrands(filtered);
    setPage(1);
    setHasNextPage(false);
  }, [allBrands, filterBrandsByLetter]);

  const loadMore = useCallback(async () => {
    if (loadingInitial || loadingMore || !hasNextPage) return;
    if (allBrands.length > 0 && selectedLetter !== "All") return;

    setLoadingMore(true);
    const controller = stopPreviousRequest();

    try {
      const nextPage = page + 1;
      const json = await fetchJson(endpoints.brands({ letter: selectedLetter, page: nextPage, limit: LIMIT }), controller.signal);
      const list = normalizeList(json);
      const arr = Array.isArray(list) ? list : [];

      if (!arr.length) {
        setHasNextPage(false);
        return;
      }

      const filtered = selectedLetter === "All" ? arr : arr.filter((b) => (b?.name || "").toUpperCase().startsWith(selectedLetter.toUpperCase()));

      setDisplayedBrands((prev) => {
        const seen = new Set(prev.map((x) => x?.id || x?._id));
        const next = filtered.filter((x) => !(seen.has(x?.id || x?._id)));
        return [...prev, ...next];
      });

      setAllBrands((prev) => {
        const seen = new Set(prev.map((x) => x?.id || x?._id));
        const next = arr.filter((x) => !(seen.has(x?.id || x?._id)));
        return [...prev, ...next];
      });

      setPage(nextPage);
      const metaHasNext = json?.meta?.hasNextPage;
      setHasNextPage(typeof metaHasNext === "boolean" ? metaHasNext : arr.length === LIMIT);
    } catch (e) {
      setHasNextPage(false);
    } finally {
      setLoadingMore(false);
    }
  }, [LIMIT, endpoints, hasNextPage, loadingInitial, loadingMore, page, selectedLetter, allBrands]);

  const onPressPopularBrand = useCallback((brandName) => {
    const brand = allBrands.find((b) => (b?.name || "").toLowerCase() === brandName.toLowerCase());
    if (brand) {
      onSelectBrand && onSelectBrand(brand);
    } else {
      onSelectPopularSearch && onSelectPopularSearch(brandName);
    }
  }, [allBrands, onSelectBrand, onSelectPopularSearch]);

  const onPressBrand = useCallback((brand) => {
    onSelectBrand && onSelectBrand(brand);
  }, [onSelectBrand]);

  const EmptyState = useMemo(() => (
    <View style={styles.emptyWrap}>
      <Text style={styles.emptyTitle}>No brands found</Text>
      <Text style={styles.emptySubtitle}>No brands starting with "{selectedLetter}"</Text>
      <TouchableOpacity style={styles.emptyBtn} onPress={() => handleLetterSelect("All")}>
        <Text style={styles.emptyBtnText}>Show All Brands</Text>
      </TouchableOpacity>
    </View>
  ), [selectedLetter, handleLetterSelect]);

  const ListHeader = useMemo(() => {
    return (
      <View>
        <View style={styles.handleWrap}><View style={styles.handle} /></View>
        {!hideTopSearch && popularBrands.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Popular Brands</Text>
            <View style={styles.pillsWrap}>
              {popularBrands.map((brandName, index) => (
                <TouchableOpacity key={`${brandName}-${index}`} onPress={() => onPressPopularBrand(brandName)} style={styles.pill}>
                  <Text style={styles.pillText}>{brandName}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
        <Text style={[styles.sectionTitle, { marginTop: hideTopSearch ? 0 : 2 }]}>All Brands</Text>
        <FlatList
          data={letters}
          keyExtractor={(x, idx) => `${x}-${idx}`}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.lettersRow}
          renderItem={({ item }) => {
            const active = item === selectedLetter;
            return (
              <TouchableOpacity onPress={() => handleLetterSelect(item)} style={[styles.letterChip, active && styles.letterChipActive]}>
                <Text style={[styles.letterText, active && styles.letterTextActive]}>{item}</Text>
              </TouchableOpacity>
            );
          }}
        />
        {selectedLetter !== "All" && (
          <View style={styles.filterIndicator}>
            <Text style={styles.filterIndicatorText}>Showing brands starting with "{selectedLetter}"</Text>
            <TouchableOpacity onPress={() => handleLetterSelect("All")}><Text style={styles.clearFilterText}>Clear</Text></TouchableOpacity>
          </View>
        )}
        <View style={{ height: 8 }} />
      </View>
    );
  }, [letters, handleLetterSelect, onPressPopularBrand, popularBrands, selectedLetter, hideTopSearch]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={closeSheet}>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={closeSheet} />
        <Animated.View
          {...panResponder.panHandlers} // ✅ Handlers cover the whole sheet now
          style={[
            styles.sheet,
            {
              height: SHEET_HEIGHT,
              maxHeight: SHEET_HEIGHT,
              transform: [{ translateY }],
            },
          ]}
        >
          <SafeAreaView edges={["bottom"]} style={styles.sheetSafe}>
            {loadingInitial ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="small" color="#0D1210" />
                <Text style={styles.loadingText}>Loading brands...</Text>
              </View>
            ) : (
              <FlatList
                data={displayedBrands}
                keyExtractor={(item, index) => String(item?.id || item?._id || index)}
                numColumns={3}
                showsVerticalScrollIndicator={false}
                columnWrapperStyle={styles.gridRow}
                contentContainerStyle={styles.sheetContent}
                ListHeaderComponent={ListHeader}
                renderItem={({ item }) => (
                  <BrandCard
                    item={item}
                    apiBaseUrl={apiBaseUrl}
                    selected={(item?.id || item?._id) === selectedBrandId}
                    onPress={onPressBrand}
                  />
                )}
                // ✅ Added onScroll to track if we should allow swiping down
                onScroll={(e) => {
                  scrollOffset.current = e.nativeEvent.contentOffset.y;
                }}
                scrollEventThrottle={16}
                onEndReachedThreshold={0.35}
                onEndReached={loadMore}
                ListEmptyComponent={EmptyState}
                ListFooterComponent={loadingMore ? <ActivityIndicator style={styles.footerLoading} /> : <View style={{ height: 14 }} />}
                removeClippedSubviews
                initialNumToRender={18}
                keyboardShouldPersistTaps="handled"
              />
            )}
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, backgroundColor: "transparent" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.10)" },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: -5 }, elevation: 10, overflow: "hidden" },
  sheetSafe: { flex: 1 },
  sheetContent: { paddingHorizontal: 18, paddingBottom: 10 },
  handleWrap: { alignItems: "center", paddingTop: 10, paddingBottom: 12 },
  handle: { width: 64, height: 6, borderRadius: 99, backgroundColor: "#C6D2CA" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#0D1210", marginBottom: 12 },
  pillsWrap: { flexDirection: "row", flexWrap: "wrap", marginBottom: 10 },
  pill: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, backgroundColor: "#EFF4F1", marginRight: 10, marginBottom: 10, elevation: 1 },
  pillText: { fontSize: 13, fontWeight: "600", color: "#0D1210" },
  lettersRow: { paddingBottom: 6 },
  letterChip: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#EFF4F1", justifyContent: "center", alignItems: "center", marginRight: 8 },
  letterChipActive: { backgroundColor: "#0D1210" },
  letterText: { fontSize: 12, fontWeight: "700", color: "#0D1210" },
  letterTextActive: { color: "#FFFFFF" },
  filterIndicator: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#EFF4F1", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginTop: 8 },
  filterIndicatorText: { fontSize: 12, color: "#55625A", fontWeight: "500" },
  clearFilterText: { fontSize: 12, color: "#0E7A43", fontWeight: "600" },
  gridRow: { justifyContent: "start", marginBottom: 12, gap:10 },
  brandCard: { width: "31.5%", height: 86, backgroundColor: "#FFFFFF", borderRadius: 14, paddingVertical: 10, paddingHorizontal: 10, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#EEF5F1", elevation: 2 },
  brandCardSelected: { borderColor: "#0D1210", shadowOpacity: 0.08, elevation: 3 },
  brandLogo: { width: 34, height: 34, marginBottom: 6 },
  brandName: { fontSize: 12, fontWeight: "700", color: "#0D1210", textAlign: "center" },
  loadingWrap: { paddingTop: 40, paddingBottom: 18, alignItems: "center" },
  loadingText: { marginTop: 10, fontSize: 13, color: "#55625A" },
  footerLoading: { paddingVertical: 14 },
  emptyWrap: { paddingVertical: 40, alignItems: "center" },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: "#0D1210", marginBottom: 6 },
  emptySubtitle: { fontSize: 13, color: "#55625A", marginBottom: 16 },
  emptyBtn: { backgroundColor: "#0D1210", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  emptyBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
});