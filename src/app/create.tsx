import { Alert } from 'react-native';
import { supabase } from '../lib/supabase';
import { saveCampaign } from '../services/savedContents';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
import { generateContent } from '../services/generateContent';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';

const platforms = ['فيسبوك', 'إنستغرام', 'تيك توك', 'واتساب'];
const goals = ['زيادة المبيعات', 'التعريف بالمنتج', 'جذب العملاء', 'زيادة التفاعل'];

export default function CreateScreen() {
  const router = useRouter();
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [hasSavedCampaign, setHasSavedCampaign] = useState(false);

  async function handleSaveCampaign() {
    if (!generated) return;

    if (hasSavedCampaign) {
      router.push('/my-works');
      return;
    }

    setSavingCampaign(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        Alert.alert(
          'تسجيل الدخول مطلوب',
          'سجّل الدخول أو أنشئ حسابًا حتى تتمكن من حفظ أعمالك.',
          [
            { text: 'لاحقًا', style: 'cancel' },
            { text: 'تسجيل الدخول', onPress: () => router.push('/account') },
          ]
        );
        return;
      }

      await saveCampaign({
        business,
        product,
        audience,
        tone: goal,
        platform,
        result: generated,
      });
      setHasSavedCampaign(true);

      Alert.alert(
        'تم الحفظ بنجاح',
        'أُضيف المحتوى إلى أعمالك المحفوظة.',
        [
          { text: 'متابعة', style: 'cancel' },
          {
            text: 'عرض أعمالي',
            onPress: () => router.push('/my-works'),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('تعذر الحفظ', error.message || 'حدث خطأ أثناء حفظ المحتوى.');
    } finally {
      setSavingCampaign(false);
    }
  }

  const [business, setBusiness] = useState('');
  const [product, setProduct] = useState('');
  const [description, setDescription] = useState('');
  const [audience, setAudience] = useState('');
  const [platform, setPlatform] = useState('فيسبوك');
  const [goal, setGoal] = useState('زيادة المبيعات');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generated, setGenerated] = useState<any>(null);
  const [generationError, setGenerationError] = useState('');

  const handleGenerate = async () => {
    if (!business.trim() || !product.trim()) {
      setGenerationError('أدخل اسم النشاط واسم المنتج أولًا.');
      return;
    }

    setIsGenerating(true);
    setGenerationError('');
    setGenerated(null);
    setHasSavedCampaign(false);

    const tones: Record<string, string> = {
      'زيادة المبيعات': 'مباشرة وتحفيزية',
      'التعريف بالمنتج': 'توضيحية',
      'جذب العملاء': 'فضولية وجاذبة',
      'زيادة التفاعل': 'تفاعلية',
    };

    try {
      const result = await generateContent({
        business: business.trim(),
        product: product.trim(),
        description: description.trim(),
        audience: audience.trim(),
        goal,
        tone: tones[goal] || 'ودودة',
        platform,
      });

      setGenerated(result);
    } catch (error) {
      setGenerationError(
        error instanceof Error ? error.message : 'حدث خطأ أثناء إنشاء المحتوى.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [draftReady, setDraftReady] = useState(false);

  const DRAFT_KEY = '@mohtaway/create-draft-v1';

  useEffect(() => {
    let active = true;

    async function restoreDraft() {
      try {
        const saved = await AsyncStorage.getItem(DRAFT_KEY);
        if (!active) return;

        if (saved) {
          const draft = JSON.parse(saved);

          setBusiness(draft.business ?? '');
          setProduct(draft.product ?? '');
          setDescription(draft.description ?? '');
          setAudience(draft.audience ?? '');
          setPlatform(draft.platform ?? 'فيسبوك');
          setGoal(draft.goal ?? 'زيادة المبيعات');
          setImageUri(draft.imageUri ?? null);
          setGenerated(draft.generated ?? null);
          setHasSavedCampaign(Boolean(draft.hasSavedCampaign));
        } else {
          const { data: { user } } = await supabase.auth.getUser();

          if (user) {
            const { data: profile, error } = await supabase
              .from('profiles')
              .select('business_name, business_description, products_services, target_audience')
              .eq('id', user.id)
              .maybeSingle();

            if (error) throw error;

            if (profile) {
              setBusiness(profile.business_name ?? '');
              setDescription(profile.business_description ?? '');
              setProduct(profile.products_services ?? '');
              setAudience(profile.target_audience ?? '');
            }
          }
        }
      } catch (error) {
        console.warn('تعذرت استعادة مسودة الإنشاء:', error);
      } finally {
        if (active) setDraftReady(true);
      }
    }

    restoreDraft();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!draftReady) return;

    const draft = {
      business,
      product,
      description,
      audience,
      platform,
      goal,
      imageUri,
      generated,
      hasSavedCampaign,
    };

    AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft)).catch(error => {
      console.warn('تعذر حفظ مسودة الإنشاء:', error);
    });
  }, [
    draftReady,
    business,
    product,
    description,
    audience,
    platform,
    goal,
    imageUri,
    generated,
    hasSavedCampaign,
  ]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  const Choice = ({
    items,
    selected,
    onSelect,
  }: {
    items: string[];
    selected: string;
    onSelect: (value: string) => void;
  }) => (
    <View style={styles.choices}>
      {items.map(item => (
        <Pressable
          key={item}
          onPress={() => onSelect(item)}
          style={[
            styles.choice,
            selected === item && styles.choiceActive,
          ]}
        >
          <Text style={[
            styles.choiceText,
            selected === item && styles.choiceTextActive,
          ]}>
            {item}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content"  />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Text style={styles.logo}>إنشاء محتوى</Text>
        </View>
<View style={styles.section}>
          <Text style={styles.label}>اسم النشاط التجاري</Text>
          <TextInput
            value={business}
            onChangeText={setBusiness}
            placeholder="مثال: متجر الأناقة"
            placeholderTextColor={Colors.muted}
            style={styles.input}
            textAlign="right"
          />

          <Text style={styles.label}>ما المنتج الذي تريد تسويقه؟</Text>
          <TextInput
            value={product}
            onChangeText={setProduct}
            placeholder="اسم المنتج أو الخدمة"
            placeholderTextColor={Colors.muted}
            style={styles.input}
            textAlign="right"
          />

          <Text style={styles.label}>وصف المنتج</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="اكتب أهم المعلومات والمميزات..."
            placeholderTextColor={Colors.muted}
            style={[styles.input, styles.textArea]}
            textAlign="right"
            multiline
          />

          <Text style={styles.label}>صورة المنتج</Text>
          {imageUri ? (
            <View>
              <Image
                source={{ uri: imageUri }}
                style={styles.previewImage}
              />
              <View style={styles.imageActions}>
                <Pressable onPress={pickImage} style={styles.imageAction}>
                  <Text style={styles.imageActionText}>تغيير الصورة</Text>
                </Pressable>
                <Pressable
                  onPress={() => setImageUri(null)}
                  style={styles.imageAction}
                >
                  <Text style={styles.removeImageText}>حذف الصورة</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable style={styles.imagePicker} onPress={pickImage}>
              <Text style={styles.imagePickerIcon}>＋</Text>
              <Text style={styles.imagePickerText}>إضافة صورة المنتج</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.section}>
          <TextInput
            value={audience}
            onChangeText={setAudience}
            placeholder="مثال: الشباب والمهتمون بالتقنية"
            placeholderTextColor={Colors.muted}
            style={styles.input}
            textAlign="right"
          />
        </View>
<View style={styles.section}>
          <Choice
            items={platforms}
            selected={platform}
            onSelect={setPlatform}
          />
        </View>

        <View style={styles.section}>
          <Choice
            items={goals}
            selected={goal}
            onSelect={setGoal}
          />
        </View>

        <Pressable
          onPress={handleGenerate}
          disabled={isGenerating}
          style={({ pressed }) => [
            styles.createButton,
            (pressed || isGenerating) && { opacity: 0.75 },
          ]}
        >
          <Text style={styles.createButtonText}>
            {isGenerating ? 'جارٍ إنشاء حملتك...' : '✦  أنشئ محتواي الآن'}
          </Text>
        </Pressable>

        {!!generationError && (
          <Text style={styles.errorText}>{generationError}</Text>
        )}

        {generated && (
          <View style={styles.resultSection}>
            <Text style={styles.resultTitle}>حملتك الإعلانية جاهزة ✨</Text>

            {!!generated.campaignIdea && (
              <View style={{
                backgroundColor: Colors.background,
                borderRadius: 14,
                padding: 13,
                borderWidth: 1,
                borderColor: Colors.border,
              }}>
                <Text style={styles.resultText}>{generated.campaignIdea}</Text>
                <Pressable
                  onPress={async () => {
                    await Clipboard.setStringAsync(String(generated.campaignIdea));
                    Alert.alert('تم النسخ', 'تم نسخ فكرة الحملة.');
                  }}
                  style={{
                    alignSelf: 'flex-start',
                    paddingVertical: 8,
                    paddingHorizontal: 13,
                    marginTop: 8,
                    borderRadius: 9,
                    backgroundColor: Colors.light,
                  }}
                >
                  <Text style={{ color: Colors.primary, fontWeight: '800' }}>
                    نسخ الفكرة
                  </Text>
                </Pressable>
              </View>
            )}

            {[
              ['hooks', 'خطافات جذابة'],
              ['titles', 'العناوين'],
              ['posts', 'المنشورات'],
              ['videoIdeas', 'أفكار الفيديو'],
              ['customerReplies', 'ردود العملاء'],
            ].map(([key, title]) => {
              const values = generated[key];
              if (!Array.isArray(values) || !values.length) return null;

              return (
                <View key={key}>
                  <Text style={styles.resultTitle}>{title}</Text>
                  {values.map((value: string, index: number) => (
                    <View
                      key={`${key}-${index}`}
                      style={{
                        backgroundColor: Colors.background,
                        borderWidth: 1,
                        borderColor: Colors.border,
                        borderRadius: 14,
                        padding: 13,
                        marginBottom: 10,
                      }}
                    >
                      <Text style={styles.resultText}>
                        {index + 1}. {value}
                      </Text>
                      <Pressable
                        onPress={async () => {
                          await Clipboard.setStringAsync(String(value));
                          Alert.alert('تم النسخ', 'تم نسخ النص بنجاح.');
                        }}
                        style={{
                          alignSelf: 'flex-start',
                          paddingVertical: 8,
                          paddingHorizontal: 13,
                          marginTop: 8,
                          borderRadius: 9,
                          backgroundColor: Colors.light,
                        }}
                      >
                        <Text style={{ color: Colors.primary, fontWeight: '800' }}>
                          نسخ النص
                        </Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              );
            })}

            {!!generated.videoAd?.cta && (
              <Text style={styles.resultText}>
                دعوة الفيديو: {generated.videoAd.cta}
              </Text>
            )}

            <Pressable
              style={{
                backgroundColor: Colors.primary,
                padding: 16,
                borderRadius: 14,
                alignItems: 'center',
                marginTop: 20,
              }}
              onPress={handleSaveCampaign}
              disabled={savingCampaign}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                {savingCampaign ? 'جارٍ الحفظ...' : hasSavedCampaign ? 'عرض أعمالي' : 'حفظ في أعمالي'}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 35,
  },
  header: {
    marginBottom: 22,
  },
  logo: {
    fontSize: 25,
    fontWeight: '900',
    color: Colors.dark,
    textAlign: 'right',
  },
  subtitle: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: 'right',
    marginTop: 8,
  },
  progress: {
    flexDirection: 'row-reverse',
    gap: 7,
    marginBottom: 25,
  },
  progressActive: {
    flex: 1,
    height: 5,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  progressInactive: {
    flex: 1,
    height: 5,
    borderRadius: 5,
    backgroundColor: Colors.border,
  },
  section: {
    backgroundColor: Colors.surface,
    padding: 17,
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: {
    color: Colors.dark,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'right',
    marginBottom: 18,
  },
  label: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    marginBottom: 8,
    marginTop: 10,
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: Colors.text,
    fontSize: 14,
  },
  imagePicker: {
    minHeight: 125,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.primary,
    borderRadius: 15,
    backgroundColor: Colors.light,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
  },
  imagePickerIcon: {
    fontSize: 30,
    color: Colors.primary,
    fontWeight: '700',
  },
  imagePickerText: {
    color: Colors.dark,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 5,
  },
  imageHint: {
    color: Colors.muted,
    fontSize: 11,
    marginTop: 5,
  },
  previewImage: {
    width: '100%',
    height: 190,
    borderRadius: 14,
    backgroundColor: Colors.light,
  },
  imageActions: {
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    gap: 12,
    marginTop: 10,
  },
  imageAction: {
    backgroundColor: Colors.light,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 11,
  },
  imageActionText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  removeImageText: {
    color: Colors.danger,
    fontWeight: '700',
    fontSize: 12,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  choices: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 9,
  },
  choice: {
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 13,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  choiceActive: {
    backgroundColor: Colors.light,
    borderColor: Colors.primary,
  },
  choiceText: {
    color: Colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  choiceTextActive: {
    color: Colors.primary,
  },
  createButton: {
    backgroundColor: Colors.primary,
    padding: 17,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 5,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  resultSection: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 17,
    marginTop: 20,
  },
  resultTitle: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'right',
    marginTop: 13,
    marginBottom: 9,
  },
  resultText: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 25,
    textAlign: 'right',
    marginBottom: 10,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 12,
  },
  note: {
    color: Colors.muted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 14,
  },
});
