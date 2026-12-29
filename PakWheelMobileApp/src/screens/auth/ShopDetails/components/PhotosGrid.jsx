// import React from "react";
// import { View, Image, StyleSheet, Dimensions } from "react-native";

// const { width: SCREEN_WIDTH } = Dimensions.get("window");
// const H_PADDING = 16;      // same as screen horizontal padding
// const GAP = 6;
// const NUM_COLUMNS = 2;

// const itemWidth =
//   (SCREEN_WIDTH - H_PADDING * 2 - GAP * (NUM_COLUMNS - 1)) / NUM_COLUMNS;
// const itemHeight = itemWidth * 0.5; // rectangle

// const PhotosGrid = ({ photos }) => {
//   return (
//     <View style={styles.container}>
//       {photos.map((uri, idx) => (
//         <Image key={idx} source={{ uri }} style={styles.image} />
//       ))}
//     </View>
//   );
// };

// export default PhotosGrid;

// const styles = StyleSheet.create({
//   container: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     justifyContent: "space-between",
//     marginTop: 14,
//   },
//   image: {
//     width: itemWidth,
//     height: itemHeight,
//     borderRadius: 12,
//     marginBottom: GAP,
//   },
// });


import React from "react";
import { View, Image, StyleSheet, Dimensions } from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const H_PADDING = 16;      // same as screen horizontal padding
const GAP = 6;
const NUM_COLUMNS = 2;

// Grid item dimensions (for 2+ images)
const gridItemWidth =
  (SCREEN_WIDTH - H_PADDING * 2 - GAP * (NUM_COLUMNS - 1)) / NUM_COLUMNS;
const gridItemHeight = gridItemWidth * 0.5; // rectangle

// Full width dimensions (for single image)
const fullWidth = SCREEN_WIDTH - H_PADDING * 2;
const fullHeight = fullWidth * 0.5; // maintain same aspect ratio, or adjust as needed

const PhotosGrid = ({ photos }) => {
  // Handle empty or invalid photos array
  if (!photos || photos.length === 0) {
    return null;
  }

  const isSingleImage = photos.length === 1;

  return (
    <View style={[
      styles.container,
      isSingleImage && styles.containerSingle
    ]}>
      {photos.map((uri, idx) => (
        <Image
          key={idx}
          source={{ uri }}
          style={isSingleImage ? styles.imageFull : styles.imageGrid}
          resizeMode="cover"
        />
      ))}
    </View>
  );
};

export default PhotosGrid;

const styles = StyleSheet.create({
  // Container for grid (2+ images)
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 14,
  },
  // Container adjustment for single image
  containerSingle: {
    justifyContent: "center",
  },
  // Grid image style (2+ images)
  imageGrid: {
    width: gridItemWidth,
    height: gridItemHeight,
    borderRadius: 12,
    marginBottom: GAP,
  },
  // Full width image style (1 image)
  imageFull: {
    width: fullWidth,
    height: fullHeight,
    borderRadius: 12,
  },
});