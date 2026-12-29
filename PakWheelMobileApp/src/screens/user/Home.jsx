import { StatusBar, StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context';
const Home = () => {
  return (
     <SafeAreaView style={styles.safe}>
    <View style={styles.container}>
       <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <Text>User Home</Text>
    </View>
    </SafeAreaView>
  )
}

export default Home

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#FFFFFF' },
    container: { flex: 1, justifyContent: 'center', textAlign: 'center', alignItems: 'center' },
})