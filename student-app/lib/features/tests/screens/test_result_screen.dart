import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/app_widgets.dart';
import '../models/test_result_model.dart';

class TestResultScreen extends StatelessWidget {
  final TestResultModel result;

  const TestResultScreen({super.key, required this.result});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        title: const Text(
          'Performance & Solutions',
          style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.close_rounded),
            onPressed: () => Navigator.of(context).pop(),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: ResponsiveContainer(
          maxWidth: 740,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Score Card
              Container(
                padding: const EdgeInsets.all(22),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [AppColors.primary, AppColors.primaryDark],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Column(
                  children: [
                    Text(
                      result.testTitle,
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: Colors.white70, fontSize: 13),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${result.score} / ${result.maxMarks}',
                      style: const TextStyle(
                        fontSize: 36,
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                        letterSpacing: -0.8,
                      ),
                    ),
                    const Text(
                      'Total Marks Obtained',
                      style: TextStyle(color: Colors.white70, fontSize: 12),
                    ),
                    const SizedBox(height: 18),
                    const Divider(color: Colors.white24),
                    const SizedBox(height: 14),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceAround,
                      children: [
                        _ScoreMetric(
                          value: '${result.totalAttempted}/${result.totalQuestions}',
                          label: 'Attempted',
                          color: const Color(0xFF93C5FD),
                        ),
                        _ScoreMetric(
                          value: '${result.totalCorrect}',
                          label: 'Right',
                          color: const Color(0xFF34D399),
                        ),
                        _ScoreMetric(
                          value: '${result.totalIncorrect}',
                          label: 'Wrong',
                          color: const Color(0xFFF87171),
                        ),
                        _ScoreMetric(
                          value: '${result.totalUnattempted}',
                          label: 'Skipped',
                          color: Colors.white70,
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 26),

              const Text(
                'Question Solutions & Breakdown',
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 12),

              ...result.answers.asMap().entries.map((entry) {
                final idx = entry.key + 1;
                final q = entry.value;

                final borderColor = q.isCorrect == true
                    ? AppColors.successBorder
                    : q.selectedOptionId != null
                        ? AppColors.dangerBorder
                        : AppColors.border;

                return Container(
                  margin: const EdgeInsets.only(bottom: 14),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: borderColor, width: 1.2),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'Question $idx',
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 14,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          if (q.isCorrect == true)
                            StatusPill.success('+${q.awardedMarks} Marks')
                          else if (q.selectedOptionId != null)
                            StatusPill.danger('${q.awardedMarks} Marks', showDot: false)
                          else
                            StatusPill.neutral('0 Marks · Skipped'),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Text(
                        q.questionText,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w500,
                          height: 1.45,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 12),

                      ...q.options.map((opt) {
                        final isUserSelection = q.selectedOptionId == opt.id;
                        final isCorrectAnswer = opt.isCorrect;

                        Color bg = AppColors.background;
                        Color border = AppColors.border;
                        Color textColor = AppColors.textSecondary;

                        if (isCorrectAnswer) {
                          bg = AppColors.successSoft;
                          border = AppColors.successBorder;
                          textColor = const Color(0xFF065F46);
                        } else if (isUserSelection && !isCorrectAnswer) {
                          bg = AppColors.dangerSoft;
                          border = AppColors.dangerBorder;
                          textColor = const Color(0xFF991B1B);
                        }

                        return Container(
                          margin: const EdgeInsets.only(bottom: 6),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                          decoration: BoxDecoration(
                            color: bg,
                            borderRadius: BorderRadius.circular(9),
                            border: Border.all(color: border),
                          ),
                          child: Row(
                            children: [
                              Text(
                                '${opt.optionKey}.',
                                style: TextStyle(fontWeight: FontWeight.w700, color: textColor),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  opt.optionText,
                                  style: TextStyle(fontSize: 13, color: textColor),
                                ),
                              ),
                              if (isCorrectAnswer)
                                const Icon(Icons.check_circle, size: 16, color: AppColors.success),
                              if (isUserSelection && !isCorrectAnswer)
                                const Icon(Icons.cancel, size: 16, color: AppColors.danger),
                            ],
                          ),
                        );
                      }),
                    ],
                  ),
                );
              }),
            ],
          ),
        ),
      ),
    );
  }
}

class _ScoreMetric extends StatelessWidget {
  final String value;
  final String label;
  final Color color;

  const _ScoreMetric({required this.value, required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(value, style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: color)),
        const SizedBox(height: 2),
        Text(label, style: const TextStyle(fontSize: 11, color: Colors.white70)),
      ],
    );
  }
}
