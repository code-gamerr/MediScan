import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http_mock_adapter/http_mock_adapter.dart';
import 'package:medscan_mobile/app.dart';
import 'package:medscan_mobile/core/api/api_client.dart';
import 'package:medscan_mobile/core/api/medscan_api.dart';
import 'package:medscan_mobile/core/storage/auth_storage.dart';
import 'package:medscan_mobile/providers/auth_provider.dart';
import 'package:medscan_mobile/providers/settings_provider.dart';

void main() {
  testWidgets('shows landing screen on launch', (WidgetTester tester) async {
    // Create mock Dio client to prevent real network calls in tests
    final dio = Dio();
    final dioAdapter = DioAdapter(dio: dio);
    
    // Mock any requests that might happen during app initialization
    dioAdapter.onGet(
      RegExp(r'.*'),
      (server) => server.reply(200, {'status': 'success', 'data': {}}),
    );
    dioAdapter.onPost(
      RegExp(r'.*'),
      (server) => server.reply(200, {'status': 'success', 'data': {}}),
    );

    // Create test services with mocked Dio client
    final storage = AuthStorage();
    final apiClient = ApiClient(storage, dio: dio);
    final api = MedscanApi(apiClient);
    final auth = AuthProvider(storage, api, apiClient);
    final settings = SettingsProvider();

    final services = TestAppServices(
      storage: storage,
      client: apiClient,
      api: api,
      auth: auth,
      settings: settings,
    );

    await tester.pumpWidget(MedscanApp(services: services));
    // Use pump with timeout instead of pumpAndSettle to avoid waiting for network
    await tester.pump(const Duration(milliseconds: 100));

    expect(find.text('Get Started'), findsOneWidget);
    expect(find.text('Login'), findsOneWidget);
    expect(find.textContaining('Smarter decisions'), findsOneWidget);
  });
}

// Test double for AppServices that accepts injected dependencies
class TestAppServices implements AppServices {
  TestAppServices({
    required this.storage,
    required this.client,
    required this.api,
    required this.auth,
    required this.settings,
  });

  @override
  final AuthStorage storage;

  @override
  final ApiClient client;

  @override
  final MedscanApi api;

  @override
  final AuthProvider auth;

  @override
  final SettingsProvider settings;
}
