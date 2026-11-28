import React, {useEffect, useState} from 'react';
import {AppState, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';
import {
  useBarcodeScannerOutput,
  type Barcode,
  type TargetBarcodeFormat,
} from 'react-native-vision-camera-barcode-scanner';

// useBarcodeScannerOutput 이 배열 참조로 memo 하므로 컴포넌트 밖에 고정
const BARCODE_FORMATS: TargetBarcodeFormat[] = ['code-128']; // 회원 출입카드 바코드 형식

type Props = {
  isActive: boolean;
  onScanned: (value: string) => void;
};

export default function BarcodeScannerView({isActive, onScanned}: Props) {
  const {t} = useTranslation();
  const {hasPermission, canRequestPermission, requestPermission} =
    useCameraPermission();

  // 키오스크(태블릿) 특성상 전면 카메라 우선, 없으면 후면
  const [position, setPosition] = useState<'front' | 'back'>('front');
  const frontDevice = useCameraDevice('front');
  const backDevice = useCameraDevice('back');
  const device =
    position === 'front' ? frontDevice ?? backDevice : backDevice ?? frontDevice;

  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => setAppActive(s === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!hasPermission && canRequestPermission) {
      requestPermission();
    }
  }, [hasPermission, canRequestPermission, requestPermission]);

  const output = useBarcodeScannerOutput({
    barcodeFormats: BARCODE_FORMATS,
    onBarcodeScanned: (barcodes: Barcode[]) => {
      const value = barcodes.find(b => b.rawValue)?.rawValue;
      if (value) onScanned(value);
    },
    onError: error => {
      console.warn('Barcode scan error:', error);
    },
  });

  if (!hasPermission) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.message}>{t('barcode.permission_required')}</Text>
        {canRequestPermission && (
          <TouchableOpacity style={styles.button} onPress={requestPermission}>
            <Text style={styles.buttonText}>{t('barcode.permission_request')}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  if (device == null) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.message}>{t('barcode.no_camera')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        isActive={isActive && appActive}
        device={device}
        outputs={[output]}
        onError={error => console.warn('Camera error:', error)}
      />
      <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
        <View style={styles.guideBox} />
        <Text style={styles.guideText}>{t('barcode.guide')}</Text>
      </View>
      {frontDevice && backDevice && (
        <TouchableOpacity
          style={styles.flipButton}
          onPress={() => setPosition(p => (p === 'front' ? 'back' : 'front'))}
        >
          <Text style={styles.flipText}>⟲</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#000', overflow: 'hidden'},
  center: {alignItems: 'center', justifyContent: 'center', padding: 20},
  message: {color: '#fff', fontSize: 18, textAlign: 'center', marginBottom: 16},
  button: {backgroundColor: '#007aff', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8},
  buttonText: {color: '#fff', fontSize: 16, fontWeight: '600'},
  guideBox: {
    width: '70%',
    maxWidth: 420,
    aspectRatio: 2,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.9)',
    borderRadius: 12,
  },
  guideText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '600',
    marginTop: 20,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 4,
  },
  flipButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flipText: {color: '#fff', fontSize: 26},
});
