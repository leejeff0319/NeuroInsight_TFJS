import ZoomableImage from "@/components/ZoomableImage";
import PageShell from "@/components/PageShell";
import TensorFlowJS from "@/components/TensorFlowJS";
import { Card, CardContent } from "@/components/ui/card";

const h2 = "text-2xl font-semibold tracking-tight";
const figures = "flex flex-col items-center justify-center gap-4 sm:flex-row";

export default function Home() {
  return (
    <PageShell title="Our Approach: TensorFlow">

      {/* Interactive Model */}
      <TensorFlowJS />

      {/* Describe Model */}
      <Card>
        <CardContent className="flex flex-col gap-4 text-base leading-relaxed">
          <h2 className={h2}>Developmental Process</h2>
          <p>
            We chose to start with TensorFlow first because it&apos;s the machine learning library that we are both most familiar with.
            We decided to use transfer learning of pretrained models after consulting Dr. Roberto Bonelli &#40;Lowy Medical&#41; about it. It turned out to be a great choice because
            we saved a lot of time and resources while training our models using Google Colab and Kaggle.
          </p>
          <h2 className={`${h2} mt-4`}>Why EfficientNet?</h2>
          <p>
            Initially, we were thinking about using the newly updated ResNet50, but ultimately
            decided to use the EfficientNet model because it was lighter weight and much faster while training. Since we were only starting with a prototype, we judged that it would be sufficient for now.
            You can check out our source code in the Code section! But here are the results to our model.
          </p>
          <h2 className={`${h2} mt-4`}>Training Layers</h2>
          <p>
            ReLU, or the rectified linear unit function, is the best when it comes to computer vision through convolutional neural networks. Not only is it cheaper and faster to compute, it isn&apos;t
            affected by the vanishing gradient problem. Also since the images we are training on are grayscale images, relu function triumphs over sigmoid or tanh functions because it can show
            extremes, black vs. white, more clearly. Leaky ReLU and parametric ReLU functions might also be fun to experiment with as well. But in our scenario, ReLU looked to be the best option.
          </p>
          <ZoomableImage
            src="/TensorFlowModel/model_saved/1/1_layers.PNG"
            width={751}
            height={363}
            alt="Secondary Image of website"
            className="mx-auto h-auto w-full max-w-2xl rounded-lg border"
          />
          <p>
            Another factor we paid attention to was the filter/kernel sizes of our additional Conv2D layers. While Smaller filter sizes are better for distinguishing in between smaller features like
            circles and rectangles, larger filter sizes are better for distinguishing in between larger features such as whole objects in an image. In our case scenario, I realized that it may be
            more important to use smaller filter sizes while implementing some 5,5 filters to avoid overfitting to the training dataset. Dropout layers were also added to prevent overfitting.
            As a result, the model was able to avoid overfitting and trained up to 16 epochs, where it stopped because it was seeming minimal to no improvements.
          </p>
          <div className={figures}>
            <ZoomableImage
              src="/TensorFlowModel/model_saved/1/1_epochs.PNG"
              width={616}
              height={433}
              alt="Epoch results of model"
              className="h-auto w-full rounded-lg border sm:w-2/5"
            />
            <ZoomableImage
              src="/TensorFlowModel/model_saved/1/1_results.PNG"
              width={1557}
              height={714}
              alt="Graph results of model"
              className="h-auto w-full rounded-lg border sm:w-3/5"
            />
          </div>
          <h2 className={`${h2} mt-4`}>Results</h2>
          <p>
            The results show a very good model fit as there are only 4 test images incorrectly predicted by the model. The metric we should focus here is actually the
            recall metric. Recall measures the ratio of true positive results over the actual positives. This is the most important in our model because as we have mentioned,
            our primary goal is to catch the false negatives during a medical examination. Minimizing Type 2 errors &#40;false negatives&#41; in humans is the primary focus of this model,
            so there should be as little image falling to the left side of the diagonal as possible. Our model does a good job for now because it only has one Neurocytoma image falsely
            labeled as Ganglioglioma. False positive rates are less important as a little bit of caution never harmed anyone!
          </p>
          <div className={figures}>
            <ZoomableImage
              src="/CM.PNG"
              width={759}
              height={761}
              alt="Confusion Matrix of model"
              className="h-auto w-full rounded-lg border sm:w-1/2"
            />
            <ZoomableImage
              src="/Recall_F1.PNG"
              width={379}
              height={327}
              alt="precision, recall, and f1 scores"
              className="h-auto w-full rounded-lg border sm:w-2/5"
            />
          </div>
        </CardContent>
      </Card>
    </PageShell>
  );
}
