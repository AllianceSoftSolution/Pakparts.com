import { View, Image, StyleSheet,Pressable } from 'react-native';

export default function ShopBottomTab({ navigation }) {
  return (
    <View style={styles.container}>
      <Pressable onPress={() => navigation.navigate('Home')}>
        <Image
          source={require('../../../../../assets/images/bottomNavCar.png')}
          style={styles.icon}
        />
      </Pressable>

      <Pressable onPress={() => navigation.navigate('FavoritesScreen')}>
        <Image
          source={require('../../../../../assets/images/heart.png')}
          style={styles.icon}
        />
      </Pressable>

      {/* <Pressable onPress={() => navigation.navigate('Login')}> */}
      <Pressable onPress={() => navigation.navigate('ProfileScreen')}>
        <Image
          source={require('../../../../../assets/images/circle-user.png')}
          style={styles.icon}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 30,
    left: 80,
    right: 80,
    height: 60,
    backgroundColor: '#0D1210',
    borderRadius: 30,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  icon: {
    width: 22,
    height: 22,
    tintColor: '#FFFFFF',
  },
});
