import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/app_widgets.dart';
import '../models/test_model.dart';
import '../models/test_result_model.dart';
import '../providers/test_engine_provider.dart';
import 'test_exam_screen.dart';
import 'test_result_screen.dart';

class TestInstructionsScreen extends StatefulWidget {
  final MockTestModel test;

  const TestInstructionsScreen({super.key, required this.test});

  @override
  State<TestInstructionsScreen> createState() => _TestInstructionsScreenState();
}

class _TestInstructionsScreenState extends State<TestInstructionsScreen> {
  bool _checkingStatus = true;
  TestResultModel? _existingResult;

  @override
  void initState() {
    super.initState();
    _checkSubmissionStatus();
  }

  Future<void> _checkSubmissionStatus() async {
    try {
      final result = await TestEngineProvider.fetchExistingResult(widget.test.id);
      if (mounted) {
        setState(() {
          _existingResult = result;
          _checkingStatus = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() => _checkingStatus = false);
      }
    }
  }

  void _startOrViewResult() {
    if (_existingResult != null) {
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (_) => TestResultScreen(result: _existingResult!),
        ),
      );
      return;
    }

    // TestExamScreen owns its own TestEngineProvider so timer & state never dispose prematurely
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(
        builder: (_) => TestExamScreen(test: widget.test),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final test = widget.test;
    final alreadySubmitted = _existingResult != null;

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Examination Briefing',
          style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16),
        ),
      ),
      body: SafeArea(
        child: ResponsiveContainer(
          maxWidth: 680,
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                test.title,
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w700,
                  letterSpacing: -0.4,
                  color: AppColors.textPrimary,
                ),
              ),
              if (test.description != null && test.description!.isNotEmpty) ...[
                const SizedBox(height: 6),
                Text(
                  test.description!,
                  style: const TextStyle(fontSize: 13, color: AppColors.textMuted),
                ),
              ],
              const SizedBox(height: 18),

              // Metrics Card
              Card(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 18, horizontal: 12),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: [
                      _MetricItem(
                        label: 'Duration',
                        value: '${test.durationMinutes} Mins',
                        icon: Icons.timer_outlined,
                      ),
                      const SizedBox(height: 36, child: VerticalDivider()),
                      _MetricItem(
                        label: 'Total Marks',
                        value: '${test.totalMarks}',
                        icon: Icons.emoji_events_outlined,
                      ),
                      const SizedBox(height: 36, child: VerticalDivider()),
                      _MetricItem(
                        label: 'Passing',
                        value: '${test.passingMarks}',
                        icon: Icons.check_circle_outline,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 18),

              if (alreadySubmitted)
                Container(
                  padding: const EdgeInsets.all(14),
                  margin: const EdgeInsets.only(bottom: 18),
                  decoration: BoxDecoration(
                    color: AppColors.successSoft,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppColors.successBorder),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.check_circle, color: AppColors.success, size: 20),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'Completed! Your Score: ${_existingResult!.score} / ${_existingResult!.maxMarks}',
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF065F46),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

              const Text(
                'Examination Rules',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 12),

              Expanded(
                child: Card(
                  child: ListView(
                    padding: const EdgeInsets.all(18),
                    children: const [
                      _RuleItem(
                        number: '1',
                        text:
                            'The countdown timer begins immediately. When the timer reaches 00:00, your attempt is automatically submitted.',
                      ),
                      _RuleItem(
                        number: '2',
                        text:
                            'Every answer you tap is autosaved locally on your device without consuming mobile data.',
                      ),
                      _RuleItem(
                        number: '3',
                        text:
                            'Standard marking scheme applies (+4.0 for correct answers, -1.0 negative marking unless specified otherwise on the question).',
                      ),
                      _RuleItem(
                        number: '4',
                        text:
                            'Skipped questions carry 0 marks with no negative deduction.',
                      ),
                      _RuleItem(
                        number: '5',
                        text:
                            'Use the top-right Question Palette to jump directly between questions or flag questions for review.',
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),

              ElevatedButton(
                onPressed: _checkingStatus ? null : _startOrViewResult,
                style: ElevatedButton.styleFrom(
                  backgroundColor: alreadySubmitted ? AppColors.success : AppColors.primary,
                ),
                child: _checkingStatus
                    ? const SizedBox(
                        height: 18,
                        width: 18,
                        child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                      )
                    : Text(
                        alreadySubmitted
                            ? 'View Performance & Solutions'
                            : 'I am Ready · Start Exam Now',
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MetricItem extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;

  const _MetricItem({required this.label, required this.value, required this.icon});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Icon(icon, color: AppColors.primary, size: 20),
        const SizedBox(height: 6),
        Text(
          value,
          style: const TextStyle(
            fontWeight: FontWeight.w700,
            fontSize: 15,
            color: AppColors.textPrimary,
          ),
        ),
        const SizedBox(height: 2),
        Text(label, style: const TextStyle(fontSize: 11, color: AppColors.textMuted)),
      ],
    );
  }
}

class _RuleItem extends StatelessWidget {
  final String number;
  final String text;

  const _RuleItem({required this.number, required this.text});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            height: 22,
            width: 22,
            decoration: BoxDecoration(
              color: AppColors.primarySoft,
              borderRadius: BorderRadius.circular(6),
            ),
            alignment: Alignment.center,
            child: Text(
              number,
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: AppColors.primary,
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(
                fontSize: 13,
                color: AppColors.textSecondary,
                height: 1.45,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
