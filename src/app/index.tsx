import React from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { ActionButton, Card, Heading, Muted, Screen } from '../components/ui';
import { Colors } from '../theme/colors';

export default function HomeScreen() {
  return (
    <Screen>
      <View style={{ gap: 5, paddingTop: 12 }}>
        <Text style={{ color: Colors.primary, textAlign: 'right', fontWeight: '800' }}>محتواي</Text>
        <Heading>كل محتواك في مكان واحد</Heading>
        <Muted>أنشئ محتوى تسويقيًا ونظّم أعمالك بسهولة.</Muted>
      </View>

      <Card style={{ backgroundColor: Colors.light, borderColor: Colors.light }}>
        <Heading>ابدأ الآن</Heading>
        <Muted>حوّل فكرتك إلى محتوى جاهز لمنصات التواصل.</Muted>
        <ActionButton title="إنشاء محتوى" onPress={() => router.push('/create')} />
      </Card>

      <Card>
        <Heading>استوديو الإعلانات</Heading>
        <Muted>جهّز فكرة إعلان ونصًا إبداعيًا لحملتك.</Muted>
        <ActionButton secondary title="فتح الاستوديو" onPress={() => router.push('/studio')} />
      </Card>

      <Card>
        <Heading>أعمالي</Heading>
        <Muted>ارجع إلى المحتوى الذي أنشأته وحفظته.</Muted>
        <ActionButton secondary title="عرض أعمالي" onPress={() => router.push('/my-works')} />
      </Card>

      <ActionButton secondary title="الحساب والإعدادات" onPress={() => router.push('/account')} />
    </Screen>
  );
}
