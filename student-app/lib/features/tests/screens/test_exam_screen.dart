import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/app_widgets.dart';
import '../models/test_model.dart';
import '../providers/test_engine_provider.dart';
import 'test_result_screen.dart';

class TestExamScreen extends StatelessWidget {
  final MockTestModel test;

  const TestExamScreen({super.key, required this.test});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => TestEngineProvider()..initializeTest(test),
      child: _TestExamView(test: test),
    );
  }
}

class _TestExamView extends StatefulWidget {
  final MockTestModel test;

  const _TestExamView({required this.test});

  @override
  State<_TestExamView> createState() => _TestExamViewState();
}

class _TestExamViewState extends State<_TestExamView> {
  bool _navigatedToResults = false;

  void _navigateToResultsIfReady(TestEngineProvider engine) {
    if (_navigatedToResults || engine.submittedResult == null) return;
    _navigatedToResults = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (_) => TestResultScreen(result: engine.submittedResult!),
        ),
      );
    });
  }

  Future<void> _submitAndShowResult(BuildContext context) async {
    final engine = context.read<TestEngineProvider>();
    final result = await engine.submitTest();
    if (!context.mounted) return;

    if (result != null) {
      _navigatedToResults = true;
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (_) => TestResultScreen(result: result),
        ),
      );
    } else if (engine.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(engine.errorMessage!),
          backgroundColor: AppColors.danger,
        ),
      );
    }
  }

  void _showSubmitConfirmation(BuildContext context) {
    final engine = context.read<TestEngineProvider>();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text(
          'Submit Examination?',
          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Review your summary before submitting. You cannot change answers after submission.',
              style: TextStyle(fontSize: 13, color: AppColors.textMuted),
            ),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.background,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppColors.border),
              ),
              child: Column(
                children: [
                  _SummaryRow(label: 'Total Questions', value: '${engine.questions.length}'),
                  _SummaryRow(label: 'Attempted', value: '${engine.attemptedCount}', color: AppColors.success),
                  _SummaryRow(label: 'Unattempted', value: '${engine.unattemptedCount}', color: AppColors.warning),
                  _SummaryRow(label: 'Marked for Review', value: '${engine.markedForReview.length}', color: const Color(0xFF9333EA)),
                ],
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Resume Exam'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              _submitAndShowResult(context);
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.success),
            child: const Text('Confirm & Submit'),
          ),
        ],
      ),
    );
  }

  void _showQuestionPalette(BuildContext context) {
    final engine = context.read<TestEngineProvider>();

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Question Palette',
                  style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                ),
                IconButton(
                  icon: const Icon(Icons.close),
                  onPressed: () => Navigator.pop(ctx),
                ),
              ],
            ),
            const SizedBox(height: 10),
            const Row(
              children: [
                _PaletteLegend(color: AppColors.success, label: 'Answered'),
                SizedBox(width: 14),
                _PaletteLegend(color: Color(0xFF9333EA), label: 'Review'),
                SizedBox(width: 14),
                _PaletteLegend(color: AppColors.border, label: 'Skipped'),
              ],
            ),
            const SizedBox(height: 16),
            Expanded(
              child: GridView.builder(
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 5,
                  crossAxisSpacing: 10,
                  mainAxisSpacing: 10,
                  childAspectRatio: 1.15,
                ),
                itemCount: engine.questions.length,
                itemBuilder: (context, idx) {
                  final q = engine.questions[idx];
                  final isAnswered = engine.selectedAnswers.containsKey(q.id);
                  final isReview = engine.markedForReview.contains(q.id);
                  final isCurrent = engine.currentIndex == idx;

                  Color bg = AppColors.surfaceSubtle;
                  Color text = AppColors.textSecondary;

                  if (isReview) {
                    bg = const Color(0xFF9333EA);
                    text = Colors.white;
                  } else if (isAnswered) {
                    bg = AppColors.success;
                    text = Colors.white;
                  }

                  return InkWell(
                    borderRadius: BorderRadius.circular(10),
                    onTap: () {
                      engine.jumpToQuestion(idx);
                      Navigator.pop(ctx);
                    },
                    child: Container(
                      decoration: BoxDecoration(
                        color: bg,
                        borderRadius: BorderRadius.circular(10),
                        border: isCurrent ? Border.all(color: AppColors.primary, width: 2.2) : null,
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        '${idx + 1}',
                        style: TextStyle(
                          color: text,
                          fontWeight: FontWeight.w700,
                          fontSize: 14,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final engine = context.watch<TestEngineProvider>();

    if (engine.submittedResult != null) {
      _navigateToResultsIfReady(engine);
    }

    if (engine.isLoading) {
      return Scaffold(
        appBar: AppBar(title: Text(widget.test.title)),
        body: const Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              CircularProgressIndicator(),
              SizedBox(height: 16),
              Text(
                'Loading exam paper & starting timer...',
                style: TextStyle(fontSize: 13, color: AppColors.textMuted),
              ),
            ],
          ),
        ),
      );
    }

    if (engine.errorMessage != null && engine.questions.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: Text(widget.test.title)),
        body: AppEmptyState(
          icon: Icons.error_outline,
          title: 'Could Not Load Examination',
          subtitle: engine.errorMessage!,
          action: ElevatedButton(
            onPressed: () => engine.initializeTest(widget.test),
            child: const Text('Retry'),
          ),
        ),
      );
    }

    final q = engine.currentQuestion;
    if (q == null) {
      return const Scaffold(
        body: AppEmptyState(
          icon: Icons.quiz_outlined,
          title: 'Empty Paper',
          subtitle: 'No questions were found in this test.',
        ),
      );
    }

    final isUrgentTime = engine.remainingSeconds < 300;
    final isReview = engine.markedForReview.contains(q.id);
    final selectedOptionId = engine.selectedAnswers[q.id];
    final progress = (engine.currentIndex + 1) / engine.questions.length;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !engine.isSubmitting) {
          _showSubmitConfirmation(context);
        }
      },
      child: Scaffold(
        appBar: AppBar(
          automaticallyImplyLeading: false,
          title: Row(
            children: [
              Text(
                'Question ${engine.currentIndex + 1} of ${engine.questions.length}',
                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: isUrgentTime ? AppColors.dangerSoft : AppColors.primarySoft,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                    color: isUrgentTime ? AppColors.dangerBorder : AppColors.primaryBorder,
                  ),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.timer_outlined,
                      size: 15,
                      color: isUrgentTime ? AppColors.danger : AppColors.primary,
                    ),
                    const SizedBox(width: 5),
                    Text(
                      engine.formattedTime,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        fontFeatures: const [FontFeature.tabularFigures()],
                        color: isUrgentTime ? AppColors.danger : AppColors.primary,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          actions: [
            IconButton(
              icon: const Icon(Icons.grid_view_rounded, size: 22),
              tooltip: 'Question Palette',
              onPressed: () => _showQuestionPalette(context),
            ),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(3),
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 3,
              backgroundColor: AppColors.surfaceSubtle,
              valueColor: const AlwaysStoppedAnimation<Color>(AppColors.primary),
            ),
          ),
        ),
        body: Stack(
          children: [
            Column(
              children: [
                Expanded(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(20),
                    child: ResponsiveContainer(
                      maxWidth: 740,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                'Attempted ${engine.attemptedCount}/${engine.questions.length}',
                                style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                              ),
                              StatusPill.brand('+${q.marks} / -${q.negativeMarks} marks'),
                            ],
                          ),
                          const SizedBox(height: 16),

                          Card(
                            child: Padding(
                              padding: const EdgeInsets.all(18),
                              child: Text(
                                q.questionText,
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w600,
                                  height: 1.5,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 18),

                          ...q.options.map((opt) {
                            final isSelected = selectedOptionId == opt.id;
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: InkWell(
                                borderRadius: BorderRadius.circular(12),
                                onTap: engine.isSubmitting
                                    ? null
                                    : () => engine.selectAnswer(q.id, opt.id),
                                child: AnimatedContainer(
                                  duration: const Duration(milliseconds: 140),
                                  padding: const EdgeInsets.all(14),
                                  decoration: BoxDecoration(
                                    color: isSelected ? AppColors.primarySoft : AppColors.surface,
                                    borderRadius: BorderRadius.circular(12),
                                    border: Border.all(
                                      color: isSelected ? AppColors.primary : AppColors.border,
                                      width: isSelected ? 2 : 1,
                                    ),
                                  ),
                                  child: Row(
                                    children: [
                                      Container(
                                        height: 30,
                                        width: 30,
                                        decoration: BoxDecoration(
                                          color: isSelected
                                              ? AppColors.primary
                                              : AppColors.surfaceSubtle,
                                          shape: BoxShape.circle,
                                        ),
                                        alignment: Alignment.center,
                                        child: Text(
                                          opt.optionKey,
                                          style: TextStyle(
                                            fontWeight: FontWeight.w700,
                                            fontSize: 12,
                                            color: isSelected
                                                ? Colors.white
                                                : AppColors.textSecondary,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Text(
                                          opt.optionText,
                                          style: TextStyle(
                                            fontSize: 14,
                                            fontWeight: isSelected ? FontWeight.w600 : FontWeight.w400,
                                            color: isSelected
                                                ? AppColors.primaryDark
                                                : AppColors.textPrimary,
                                          ),
                                        ),
                                      ),
                                      if (isSelected)
                                        const Icon(
                                          Icons.check_circle_rounded,
                                          color: AppColors.primary,
                                          size: 20,
                                        ),
                                    ],
                                  ),
                                ),
                              ),
                            );
                          }),
                        ],
                      ),
                    ),
                  ),
                ),

                // Bottom Controls Toolbar
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: const BoxDecoration(
                    color: AppColors.surface,
                    border: Border(top: BorderSide(color: AppColors.border)),
                  ),
                  child: SafeArea(
                    top: false,
                    child: ResponsiveContainer(
                      maxWidth: 740,
                      child: Row(
                        children: [
                          IconButton(
                            onPressed: engine.isSubmitting
                                ? null
                                : () => engine.toggleMarkForReview(q.id),
                            icon: Icon(
                              isReview ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
                              color: isReview ? const Color(0xFF9333EA) : AppColors.textMuted,
                            ),
                            tooltip: 'Mark for Review',
                          ),
                          if (selectedOptionId != null)
                            TextButton(
                              onPressed: engine.isSubmitting
                                  ? null
                                  : () => engine.clearResponse(q.id),
                              child: const Text(
                                'Clear',
                                style: TextStyle(fontSize: 12, color: AppColors.textMuted),
                              ),
                            ),
                          const Spacer(),
                          if (engine.currentIndex > 0) ...[
                            OutlinedButton(
                              style: OutlinedButton.styleFrom(
                                minimumSize: const Size(0, 40),
                                padding: const EdgeInsets.symmetric(horizontal: 14),
                              ),
                              onPressed: engine.isSubmitting ? null : () => engine.previousQuestion(),
                              child: const Text('Prev'),
                            ),
                            const SizedBox(width: 8),
                          ],
                          if (engine.currentIndex < engine.questions.length - 1) ...[
                            ElevatedButton(
                              style: ElevatedButton.styleFrom(
                                minimumSize: const Size(0, 40),
                                padding: const EdgeInsets.symmetric(horizontal: 16),
                              ),
                              onPressed: engine.isSubmitting ? null : () => engine.nextQuestion(),
                              child: const Text('Next'),
                            ),
                            const SizedBox(width: 8),
                          ],
                          ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppColors.success,
                              minimumSize: const Size(0, 40),
                              padding: const EdgeInsets.symmetric(horizontal: 16),
                            ),
                            onPressed: engine.isSubmitting
                                ? null
                                : () => _showSubmitConfirmation(context),
                            child: const Text('Submit'),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),

            if (engine.isSubmitting)
              Container(
                color: Colors.black45,
                child: const Center(
                  child: Card(
                    child: Padding(
                      padding: EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          CircularProgressIndicator(),
                          SizedBox(height: 16),
                          Text(
                            'Submitting & grading your answers...',
                            style: TextStyle(fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _SummaryRow extends StatelessWidget {
  final String label;
  final String value;
  final Color? color;

  const _SummaryRow({required this.label, required this.value, this.color});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
          Text(
            value,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: color ?? AppColors.textPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _PaletteLegend extends StatelessWidget {
  final Color color;
  final String label;

  const _PaletteLegend({required this.color, required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          height: 12,
          width: 12,
          decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3)),
        ),
        const SizedBox(width: 5),
        Text(label, style: const TextStyle(fontSize: 11, color: AppColors.textMuted)),
      ],
    );
  }
}
