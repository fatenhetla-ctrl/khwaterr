import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Colors } from '../theme/colors';
import { improvePrompt } from '../services/improvePrompt';

const types = ['صورة', 'فيديو', 'صوت', 'موسيقى'];
const stylesList = ['واقعي', 'سينمائي', 'كرتوني', 'ثلاثي الأبعاد', 'أنمي', 'مائي'];
const ratios = ['9:16 عمودي', '16:9 أفقي', '1:1 مربع'];

export default function PromptStudioScreen() {
  const router = useRouter();
  const [type, setType] = useState('صورة');
  const [idea, setIdea] = useState('');
  const [style, setStyle] = useState('سينمائي');
  const [ratio, setRatio] = useState('9:16 عمودي');
  const [details, setDetails] = useState('');
  const [lighting, setLighting] = useState('إضاءة ناعمة ومتوازنة');
  const [camera, setCamera] = useState('لقطة واضحة بتكوين احترافي');
  const [negative, setNegative] = useState('');
  const [generated, setGenerated] = useState('');
  const [loading, setLoading] = useState(false);

  const buildPrompt = async () => {
    if (!idea.trim()) {
      Alert.alert('أدخل الفكرة أولاً', 'اكتب وصفًا مختصرًا لما تريد إنشاءه.');
      return;
    }

    setLoading(true);
    setGenerated('');

    try {
      const result = await improvePrompt({
        idea: idea.trim(),
        type,
        style,
        details,
        ratio,
        lighting,
        camera,
        negative,
      });

      const output = [
        result.title ? `العنوان: ${result.title}` : '',
        result.prompt,
        result.negative_prompt ? `\\nما يجب تجنبه:\\n${result.negative_prompt}` : '',
        Array.isArray(result.tips) && result.tips.length
          ? `\\nنصائح:\\n${result.tips.map((tip: string) => `• ${tip}`).join('\\n')}`
          : '',
      ].filter(Boolean).join('\\n\\n');

      setGenerated(output);
    } catch (error) {
      Alert.alert(
        'تعذر تحسين البرومبت',
        error instanceof Error ? error.message : 'حاول مرة أخرى.'
      );
    } finally {
      setLoading(false);
    }
  };

  const copyPrompt = async () => {
    if (!generated) return;
    await Clipboard.setStringAsync(generated);
    Alert.alert('تم النسخ', 'أصبح البرومبت جاهزًا للصق في أداة التوليد.');
  };

  const ChoiceGroup = ({
    title,
    items,
    selected,
    onSelect,
  }: {
    title: string;
    items: string[];
    selected: string;
    onSelect: (value: string) => void;
  }) => (
    <View style={styles.section}>
      <Text style={styles.label}>{title}</Text>
      <View style={styles.choices}>
        {items.map(item => (
          <Pressable
            key={item}
            onPress={() => onSelect(item)}
            style={[styles.choice, selected === item && styles.choiceActive]}
          >
            <Text style={[styles.choiceText, selected === item && styles.choiceTextActive]}>
              {item}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>رجوع</Text>
          </Pressable>
          <Text style={styles.title}>استوديو توليد البرومبت</Text>
        </View>

        <Text style={styles.subtitle}>
          {type === 'فيديو' ? 'حوّل فكرتك إلى فيلم كامل بمشاهده وسيناريوهاته وبرومبتات توليده.' : 'حوّل فكرتك إلى برومبت منظم وجاهز للاستخدام في أدوات التوليد.'}
        </Text>

        <ChoiceGroup title="نوع البرومبت" items={types} selected={type} onSelect={setType} />

        <View style={styles.section}>
          <Text style={styles.label}>الفكرة الأساسية</Text>
          <TextInput
            value={idea}
            onChangeText={setIdea}
            placeholder="صف ما تريد إنشاءه..."
            placeholderTextColor={Colors.muted}
            style={[styles.input, styles.multiline]}
            multiline
            textAlign="right"
          />

          <Text style={styles.label}>تفاصيل إضافية</Text>
          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="الشخصيات، المكان، الأحداث، العناصر..."
            placeholderTextColor={Colors.muted}
            style={[styles.input, styles.multiline]}
            multiline
            textAlign="right"
          />
        </View>

        <ChoiceGroup
          title="الأسلوب الفني"
          items={stylesList}
          selected={style}
          onSelect={setStyle}
        />

        <ChoiceGroup
          title="مقاس العمل"
          items={ratios}
          selected={ratio}
          onSelect={setRatio}
        />

        <View style={styles.section}>
          <Text style={styles.label}>الإضاءة</Text>
          <TextInput
            value={lighting}
            onChangeText={setLighting}
            placeholder="وصف الإضاءة"
            placeholderTextColor={Colors.muted}
            style={styles.input}
            textAlign="right"
          />

          <Text style={styles.label}>زاوية التصوير والتكوين</Text>
          <TextInput
            value={camera}
            onChangeText={setCamera}
            placeholder="زاوية الكاميرا وحركة المشهد"
            placeholderTextColor={Colors.muted}
            style={styles.input}
            textAlign="right"
          />

          <Text style={styles.label}>عناصر يجب تجنبها (اختياري)</Text>
          <TextInput
            value={negative}
            onChangeText={setNegative}
            placeholder="اكتب العناصر غير المرغوبة"
            placeholderTextColor={Colors.muted}
            style={styles.input}
            textAlign="right"
          />
        </View>

        <Pressable style={styles.primaryButton} onPress={buildPrompt} disabled={loading}>
          <Text style={styles.primaryButtonText}>{loading ? "جارٍ إعداد العمل..." : type === "فيديو" ? "إنشاء برومبت الفيلم الكامل" : "تحسين البرومبت بالذكاء الاصطناعي"} </Text>
        </Pressable>

        {generated ? (
          <View style={styles.resultSection}>
            <Text style={styles.resultTitle}>{type === "فيديو" ? "برومبت الفيلم الكامل" : "البرومبت الناتج"}</Text>
            <Text selectable style={styles.resultText}>{generated}</Text>
            <Pressable style={styles.copyButton} onPress={copyPrompt}>
              <Text style={styles.copyButtonText}>نسخ البرومبت</Text>
            </Pressable>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => setGenerated('')}
            >
              <Text style={styles.secondaryButtonText}>إنشاء برومبت جديد</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 18, paddingBottom: 45 },
  header: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: { color: Colors.dark, fontSize: 21, fontWeight: '900' },
  back: { color: Colors.primary, fontWeight: '800', padding: 8 },
  subtitle: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: 'right',
    lineHeight: 22,
    marginBottom: 16,
  },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 12,
  },
  label: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'right',
    marginBottom: 10,
    marginTop: 5,
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 13,
    color: Colors.text,
    marginBottom: 10,
  },
  multiline: { minHeight: 85, textAlignVertical: 'top' },
  choices: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  choice: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    paddingVertical: 9,
    paddingHorizontal: 13,
    backgroundColor: Colors.background,
  },
  choiceActive: { backgroundColor: Colors.light, borderColor: Colors.primary },
  choiceText: { color: Colors.muted, fontSize: 12, fontWeight: '700' },
  choiceTextActive: { color: Colors.primary },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginTop: 3,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  resultSection: {
    marginTop: 20,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    gap: 12,
  },
  resultTitle: {
    color: Colors.dark,
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'right',
  },
  resultText: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 25,
    textAlign: 'right',
  },
  copyButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
  },
  copyButtonText: { color: '#FFFFFF', fontWeight: '900' },
  secondaryButton: {
    backgroundColor: Colors.light,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  secondaryButtonText: { color: Colors.primary, fontWeight: '800' },
});
